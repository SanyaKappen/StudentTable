const DEFAULT_API_BASE_URL = 'http://localhost:3001'

function getApiBaseUrl() {
  return import.meta.env?.VITE_API_BASE_URL?.trim() || DEFAULT_API_BASE_URL
}

async function requestJson(path, init) {
  const baseUrl = getApiBaseUrl()
  const url = `${baseUrl}${path}`

  const res = await fetch(url, {
    ...init,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  })

  if (res.status === 204) return null

  const contentType = res.headers.get('content-type') || ''
  const isJson = contentType.includes('application/json')
  const body = isJson ? await res.json().catch(() => null) : await res.text().catch(() => '')

  if (!res.ok) {
    const message =
      (body && typeof body === 'object' && typeof body.message === 'string' && body.message) ||
      (typeof body === 'string' && body) ||
      `Request failed (${res.status})`
    throw new Error(message)
  }

  return body
}

export function listStudents(signal) {
  return requestJson('/students', { method: 'GET', signal })
}

export function createStudent(dto) {
  return requestJson('/students', { method: 'POST', body: JSON.stringify(dto) })
}

export function updateStudent(id, dto) {
  return requestJson(`/students/${id}`, { method: 'PATCH', body: JSON.stringify(dto) })
}

export function deleteStudent(id) {
  return requestJson(`/students/${id}`, { method: 'DELETE' })
}

