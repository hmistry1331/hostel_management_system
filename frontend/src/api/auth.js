import apiClient from './client'

export const login = (payload) => apiClient.post('/auth/login', payload)
export const signup = (payload) => apiClient.post('/auth/signup', payload)
export const verifyEmail = (token) => apiClient.put('/auth/verify-email', { token })
export const getColleges = () => apiClient.get('/colleges')
export const previewCollegeImport = (file) => {
  const form = new FormData()
  form.append('file', file)
  return apiClient.post('/system-head/colleges/import/preview', form)
}
export const importColleges = (file) => {
  const form = new FormData()
  form.append('file', file)
  return apiClient.post('/system-head/colleges/import', form)
}
