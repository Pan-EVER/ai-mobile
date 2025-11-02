import { ref, type Ref } from 'vue'

export interface StreamEvent {
  type: 'delta' | 'thinking' | 'finish' | 'usage' | 'error' | 'done'
  text?: string
  finish_reason?: string
  usage?: {
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
  }
  error?: string
}

export interface UseNdjsonStreamOptions {
  onDelta?: (text: string) => void
  onThinking?: (text: string) => void
  onFinish?: (reason: string) => void
  onUsage?: (usage: StreamEvent['usage']) => void
  onError?: (error: string) => void
  onDone?: () => void
}

export interface UseNdjsonStreamReturn {
  isStreaming: Ref<boolean>
  error: Ref<string | null>
  abort: () => void
  start: (url: string, body: any) => Promise<void>
}

export function useNdjsonStream(options: UseNdjsonStreamOptions = {}): UseNdjsonStreamReturn {
  const isStreaming = ref(false)
  const error = ref<string | null>(null)
  let abortController: AbortController | null = null

  const abort = () => {
    if (abortController) {
      abortController.abort()
      abortController = null
    }
    isStreaming.value = false
  }

  const start = async (url: string, body: any): Promise<void> => {
    if (isStreaming.value) {
      abort()
    }

    isStreaming.value = true
    error.value = null
    abortController = new AbortController()

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        signal: abortController.signal,
      })

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      const reader = response.body?.getReader()
      if (!reader) {
        throw new Error('Response body is not readable')
      }

      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()

        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')

        // 保留最后一行（可能不完整）
        buffer = lines.pop() || ''

        for (const line of lines) {
          const trimmedLine = line.trim()
          if (!trimmedLine) continue

          try {
            const event: StreamEvent = JSON.parse(trimmedLine)

            switch (event.type) {
              case 'delta':
                if (event.text && options.onDelta) {
                  options.onDelta(event.text)
                }
                break
              case 'thinking':
                if (event.text && options.onThinking) {
                  options.onThinking(event.text)
                }
                break
              case 'finish':
                if (options.onFinish) {
                  options.onFinish(event.finish_reason || 'stop')
                }
                break
              case 'usage':
                if (event.usage && options.onUsage) {
                  options.onUsage(event.usage)
                }
                break
              case 'error':
                if (event.error) {
                  error.value = event.error
                  if (options.onError) {
                    options.onError(event.error)
                  }
                }
                break
              case 'done':
                if (options.onDone) {
                  options.onDone()
                }
                break
            }
          } catch (parseError) {
            console.warn('Failed to parse NDJSON line:', trimmedLine, parseError)
          }
        }
      }
    } catch (fetchError: any) {
      if (fetchError.name !== 'AbortError') {
        const errorMessage = fetchError.message || 'Stream request failed'
        error.value = errorMessage
        if (options.onError) {
          options.onError(errorMessage)
        }
      }
    } finally {
      isStreaming.value = false
      abortController = null
    }
  }

  return {
    isStreaming,
    error,
    abort,
    start,
  }
}
