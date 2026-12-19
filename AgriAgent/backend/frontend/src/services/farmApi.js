export async function getWeather({ latitude, longitude }) {
  const params = new URLSearchParams({
    lat: String(latitude),
    lon: String(longitude),
  })
  const response = await fetch(
    `https://musananjireddy--agrisethu-farm-api-api.modal.run/weather?${params}`
  )

  if (!response.ok) {
    throw new Error(`Weather API error: ${response.status}`)
  }

  return response.json()
}

export async function getMarket(commodity, state) {
  const marketCropMap = {
    Tomato: 'Tomato',
    Potato: 'Potato',
    Corn: 'Maize',
    Capsicum: 'Capsicum',
    Pepper_bell: 'Capsicum',
    'Pepper bell': 'Capsicum',
    'Bell pepper': 'Capsicum',
  }
  commodity = marketCropMap[commodity] || commodity
  const params = new URLSearchParams({ commodity, state })
  const marketApiUrl = import.meta.env.DEV
    ? 'http://127.0.0.1:8000/api/market'
    : 'https://musananjireddy--agrisethu-farm-api-api.modal.run/market'
  const response = await fetch(
    `${marketApiUrl}?${params}`
  )

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error || error.detail || `Market API error: ${response.status}`)
  }

  return response.json()
}

