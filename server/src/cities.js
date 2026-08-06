// A small hardcoded list of Pakistani cities/villages with approximate
// coordinates. Kept local (no geocoding API) so the demo works offline.

export const CITIES = [
  { city: 'Multan', lat: 30.1575, lng: 71.5249 },
  { city: 'Lahore', lat: 31.5204, lng: 74.3587 },
  { city: 'Karachi', lat: 24.8607, lng: 67.0011 },
  { city: 'Faisalabad', lat: 31.4504, lng: 73.1350 },
  { city: 'Rawalpindi', lat: 33.5651, lng: 73.0169 },
  { city: 'Islamabad', lat: 33.6844, lng: 73.0479 },
  { city: 'Peshawar', lat: 34.0151, lng: 71.5249 },
  { city: 'Quetta', lat: 30.1798, lng: 66.9750 },
  { city: 'Hyderabad', lat: 25.3960, lng: 68.3578 },
  { city: 'Sukkur', lat: 27.7052, lng: 68.8574 },
  { city: 'Bahawalpur', lat: 29.3956, lng: 71.6836 },
  { city: 'Sargodha', lat: 32.0740, lng: 72.6861 },
  { city: 'Gujranwala', lat: 32.1877, lng: 74.1945 },
  { city: 'Sahiwal', lat: 30.6682, lng: 73.1115 },
  { city: 'Sheikhupura', lat: 31.7167, lng: 73.9850 },
  { city: 'Mardan', lat: 34.1989, lng: 72.0231 },
  { city: 'Kasur', lat: 31.1156, lng: 74.4469 },
  { city: 'Rahim Yar Khan', lat: 28.4202, lng: 70.3035 },
  { city: 'Muzaffargarh', lat: 30.0727, lng: 71.1938 },
  { city: 'Vehari', lat: 30.0456, lng: 72.3529 },
  { city: 'Khanewal', lat: 30.3017, lng: 71.9321 },
  { city: 'Jhang', lat: 31.3061, lng: 72.3255 },
  { city: 'D.G. Khan', lat: 30.0522, lng: 70.6465 },
  { city: 'Dera Ismail Khan', lat: 31.8313, lng: 70.9019 },
  { city: 'Okara', lat: 30.8105, lng: 73.4597 },
  { city: 'Abbottabad', lat: 34.1688, lng: 73.2215 },
  { city: 'Mirpur Khas', lat: 25.5276, lng: 69.0111 },
  { city: 'Chiniot', lat: 31.7200, lng: 72.9784 },
  { city: 'Attock', lat: 33.7667, lng: 72.3598 },
  { city: 'Gwadar', lat: 25.1216, lng: 62.3254 },
  { city: 'Khairpur', lat: 27.5295, lng: 68.7590 }
];

/** Simple case-insensitive substring filter. */
export function searchCities(query = '') {
  const q = query.trim().toLowerCase();
  if (!q) return CITIES.slice(0, 8);
  return CITIES.filter((c) => c.city.toLowerCase().includes(q)).slice(0, 8);
}
