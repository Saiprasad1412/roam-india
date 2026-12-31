// Generated from existing licensed WebP photos by scripts/responsive-images.mjs.
const widths: Record<string,{original:number;variants:number[]}> = {
  "araku-mist": {
    "original": 1200,
    "variants": [
      480,
      800
    ]
  },
  "borra-caves": {
    "original": 960,
    "variants": [
      480,
      800
    ]
  },
  "coorg": {
    "original": 1280,
    "variants": [
      480,
      800,
      1200
    ]
  },
  "gokarna": {
    "original": 1280,
    "variants": [
      480,
      800,
      1200
    ]
  },
  "hyderabad": {
    "original": 1200,
    "variants": [
      480,
      800
    ]
  },
  "kerala-hero": {
    "original": 1800,
    "variants": [
      480,
      800,
      1200
    ]
  },
  "kerala": {
    "original": 1200,
    "variants": [
      480,
      800
    ]
  },
  "kodaikanal-lake": {
    "original": 960,
    "variants": [
      480,
      800
    ]
  },
  "madurai": {
    "original": 1280,
    "variants": [
      480,
      800,
      1200
    ]
  },
  "malpe-beach": {
    "original": 960,
    "variants": [
      480,
      800
    ]
  },
  "mattupetty-dam": {
    "original": 960,
    "variants": [
      480,
      800
    ]
  },
  "munnar": {
    "original": 1280,
    "variants": [
      480,
      800,
      1200
    ]
  },
  "murudeshwar": {
    "original": 1280,
    "variants": [
      480,
      800,
      1200
    ]
  },
  "mysuru": {
    "original": 1280,
    "variants": [
      480,
      800,
      1200
    ]
  },
  "ramanathaswamy": {
    "original": 960,
    "variants": [
      480,
      800
    ]
  },
  "rameswaram": {
    "original": 1280,
    "variants": [
      480,
      800,
      1200
    ]
  },
  "room-example-comfort": {
    "original": 960,
    "variants": [
      480,
      800
    ]
  },
  "room-example-essential": {
    "original": 960,
    "variants": [
      480,
      800
    ]
  },
  "room-example-luxury": {
    "original": 960,
    "variants": [
      480,
      800
    ]
  },
  "stay-houseboat": {
    "original": 960,
    "variants": [
      480,
      800
    ]
  },
  "thekkady": {
    "original": 960,
    "variants": [
      480,
      800
    ]
  },
  "udupi-temple": {
    "original": 960,
    "variants": [
      480,
      800
    ]
  },
  "vizag": {
    "original": 1280,
    "variants": [
      480,
      800,
      1200
    ]
  },
  "warangal": {
    "original": 1280,
    "variants": [
      480,
      800,
      1200
    ]
  }
}
export function travelImageSources(file:string){
 const base="/images/"+file+".webp"
 const sizes=widths[file]
 if(!sizes)return {src:base,srcSet:undefined}
 return {src:base,srcSet:[...sizes.variants.map(w=>"/images/variants/"+file+"-"+w+".webp "+w+"w"),base+" "+sizes.original+"w"].join(", ")}
}
