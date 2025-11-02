import request from '@/utils/request'

// 发送消息（非流式）
export const send = (data: any) => request.post<null>('/chat/send', data)

// 获取流式聊天的完整 URL
export const getStreamChatUrl = () => {
  const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
  return `${baseURL}/api/chat/send`
}
