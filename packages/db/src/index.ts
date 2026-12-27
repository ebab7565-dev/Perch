export const campuses = [
  { slug:"monash-clayton", university:"Monash University", name:"Monash Clayton", suburb:"Clayton", lat:-37.9105, lng:145.1347 },
  { slug:"monash-caulfield", university:"Monash University", name:"Monash Caulfield", suburb:"Caulfield East", lat:-37.877, lng:145.045 },
  { slug:"unimelb-parkville", university:"University of Melbourne", name:"UniMelb Parkville", suburb:"Parkville", lat:-37.798, lng:144.96 },
  { slug:"rmit-city", university:"RMIT University", name:"RMIT City", suburb:"Melbourne CBD", lat:-37.808, lng:144.963 },
  { slug:"deakin-burwood", university:"Deakin University", name:"Deakin Burwood", suburb:"Burwood", lat:-37.847, lng:145.115 },
  { slug:"latrobe-bundoora", university:"La Trobe University", name:"La Trobe Bundoora", suburb:"Bundoora", lat:-37.721, lng:145.048 },
  { slug:"swinburne-hawthorn", university:"Swinburne University", name:"Swinburne Hawthorn", suburb:"Hawthorn", lat:-37.822, lng:145.039 },
] as const;
export const tables = ["users","profiles","campuses","suburbs","stops","sources","raw_observations","listings","listing_sources","photos","shortlists","saved_searches","alert_consents","wanted_posts","enquiries","reports","moderation_actions","audit_log","partners","partner_feeds","feed_runs","commute_cache"] as const;
