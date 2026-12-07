export type PropertyStatus = 'pending' | 'approved' | 'paused' | 'rejected'

export interface PropertyAmenities {
  wifi: boolean
  air_conditioning: boolean
  kitchen: boolean
  parking: boolean
  hot_water: boolean
  power_generator: boolean
  water_tank: boolean
  swimming_pool: boolean
}

export interface PropertyCapacities {
  max_guests: number
  bedrooms_count: number
  beds_count: number
  baths_count: number
}

export interface PropertyPolicies {
  no_parties: boolean
  no_smoking: boolean
  pet_friendly: boolean
}

export interface PropertyPricing {
  price_per_night: number
  currency: 'USD' | 'VES' | string
  min_nights: number
}

export interface Property {
  id: string | number
  name: string
  category: string
  description: string
  whatsapp_number: string
  state: string
  municipality: string
  formatted_address: string
  latitude: number
  longitude: number
  pricing: PropertyPricing
  amenities: PropertyAmenities
  capacities: PropertyCapacities
  policies: PropertyPolicies
  image_urls: string[]
  status?: PropertyStatus
  discovery_score?: number
}

export type PropertyPayload = Omit<Property, 'id' | 'status' | 'discovery_score'>