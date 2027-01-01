-- Round 3: thirteen researched, demo-only tour proposals. No departure or availability creation.
-- Existing itinerary, payment, reservation, hold and draft snapshots remain intact.
-- Hyderabad is a planning reference only; local route days and pickup/drop are disclosed.
DO $catalog$
DECLARE item jsonb; tier_name text; offers jsonb; offer jsonb; i int:=0; n int; amount int;
 nights text; plan_stay text; ride text; meal text; pace text; activity text; home_basis text;
 retire text[]:=ARRAY['lake-cruise','canal-stay','south-kerala-circuit','south-coastal-karnataka','south-mysuru-coorg','food-trail'];
BEGIN
 IF (SELECT count(*) FROM catalog_packages WHERE slug=ANY(retire) AND operator_slug='demo' AND demo AND status='published' AND is_public)<>6
 THEN RAISE EXCEPTION 'Expected six original published retirement rows; inspect before proceeding'; END IF;
 IF EXISTS(SELECT 1 FROM demo_group_reservations r JOIN demo_departures d ON d.id=r.departure_id WHERE d.slug=ANY(retire) AND r.catalog_snapshot IS NULL)
 OR EXISTS(SELECT 1 FROM demo_holds h JOIN demo_departures d ON d.id=h.departure_id WHERE d.slug=ANY(retire) AND h.catalog_snapshot IS NULL)
 OR EXISTS(SELECT 1 FROM trip_plans p WHERE p.package_slug=ANY(retire) AND p.catalog_snapshot IS NULL)
 THEN RAISE EXCEPTION 'Owner snapshot missing for retiring route'; END IF;
  -- Generic three-day food-trail overlaps the more concrete one-day tasting
 -- itinerary and city heritage; hotel nights alone add no independent route.
 IF EXISTS(SELECT 1 FROM demo_holds h JOIN demo_departures d ON d.id=h.departure_id WHERE d.slug='food-trail')
 OR EXISTS(SELECT 1 FROM demo_group_reservations g JOIN demo_departures d ON d.id=g.departure_id WHERE d.slug='food-trail')
 OR EXISTS(SELECT 1 FROM trip_plans t WHERE t.package_slug='food-trail')
 OR EXISTS(SELECT 1 FROM demo_bookings b WHERE b.slug='food-trail')
 OR EXISTS(SELECT 1 FROM customer_wishlist w WHERE w.package_slug='food-trail')
 OR EXISTS(SELECT 1 FROM private_travel_collection_items c WHERE c.kind='package' AND c.value='food-trail')
 OR EXISTS(SELECT 1 FROM demo_group_waitlists w WHERE w.slug='food-trail')
 THEN RAISE EXCEPTION 'Food-trail owner reference changed; inspect safe retirement';END IF;
 FOR item IN SELECT value FROM jsonb_array_elements($proposals$
[
  {
    "slug": "hyderabad-food-day",
    "title": "Hyderabad Flavours & Old City Walk",
    "region": "Telangana",
    "destination": "hyderabad",
    "place": "Hyderabad",
    "pickup": "Hyderabad",
    "end": "Hyderabad",
    "prices": [
      2299,
      3499,
      5499
    ],
    "route": [
      "Hyderabad"
    ],
    "days": [
      {
        "title": "City tastes and heritage",
        "overnight": "None",
        "places": [
          {
            "destination": "Nampally",
            "title": "Ram Ki Bandi breakfast area",
            "description": "Suggested verified branch; dosa/idli tasting subject to current food safety and operating hours",
            "image_key": "ramki-dosa",
            "image_label": "Historical Ram Ki Bandi dosa photograph; dish reference, not venue or confirmed supplier"
          },
          {
            "destination": "Hyderabad Old City",
            "title": "Charminar",
            "description": "Historic monument precinct",
            "image_key": "hyderabad",
            "image_label": "Charminar"
          },
          {
            "destination": "Hyderabad Old City",
            "title": "Laad Bazaar",
            "description": "Traditional market walk",
            "image_key": "charminar-laad",
            "image_label": "Laad Bazaar"
          },
          {
            "destination": "Ghansi Bazaar",
            "title": "Hotel Shadab lunch area",
            "description": "Suggested branch for shared biryani tasting or dietary alternative; operator to confirm current compliance",
            "image_key": "hyderabadi-biryani",
            "image_label": "Representative Hyderabadi biryani dish; not a Hotel Shadab photograph or supplier claim"
          },
          {
            "destination": "Lakdikapul",
            "title": "Cafe Niloufer tea stop",
            "description": "Suggested Red Hills/Lakdikapul outlet; confirm hours and food safety",
            "image_key": "irani-chai",
            "image_label": "Representative Irani chai and Osmania biscuits near Charminar; not a Cafe Niloufer photograph"
          },
          {
            "destination": "Hussain Sagar",
            "title": "Tank Bund waterfront",
            "description": "Evening walk only as traffic and daylight permit",
            "image_key": "hussain-sagar",
            "image_label": "Buddha statue at Hussain Sagar lake; area reference"
          },
          {
            "destination": "Hyderabad",
            "title": "Hyderabadi dinner",
            "description": "Confirmed local restaurant required, dietary preferences accommodated where available"
          }
        ],
        "day": 1,
        "activities": [
          "Ram Ki Bandi breakfast area",
          "Charminar",
          "Laad Bazaar",
          "Hotel Shadab lunch area",
          "Cafe Niloufer tea stop",
          "Tank Bund waterfront",
          "Hyderabadi dinner"
        ],
        "sights": [
          {
            "destination": "Nampally",
            "title": "Ram Ki Bandi breakfast area",
            "description": "Suggested verified branch; dosa/idli tasting subject to current food safety and operating hours",
            "image_key": "ramki-dosa",
            "image_label": "Historical Ram Ki Bandi dosa photograph; dish reference, not venue or confirmed supplier"
          },
          {
            "destination": "Hyderabad Old City",
            "title": "Charminar",
            "description": "Historic monument precinct",
            "image_key": "hyderabad",
            "image_label": "Charminar"
          },
          {
            "destination": "Hyderabad Old City",
            "title": "Laad Bazaar",
            "description": "Traditional market walk",
            "image_key": "charminar-laad",
            "image_label": "Laad Bazaar"
          },
          {
            "destination": "Ghansi Bazaar",
            "title": "Hotel Shadab lunch area",
            "description": "Suggested branch for shared biryani tasting or dietary alternative; operator to confirm current compliance",
            "image_key": "hyderabadi-biryani",
            "image_label": "Representative Hyderabadi biryani dish; not a Hotel Shadab photograph or supplier claim"
          },
          {
            "destination": "Lakdikapul",
            "title": "Cafe Niloufer tea stop",
            "description": "Suggested Red Hills/Lakdikapul outlet; confirm hours and food safety",
            "image_key": "irani-chai",
            "image_label": "Representative Irani chai and Osmania biscuits near Charminar; not a Cafe Niloufer photograph"
          },
          {
            "destination": "Hussain Sagar",
            "title": "Tank Bund waterfront",
            "description": "Evening walk only as traffic and daylight permit",
            "image_key": "hussain-sagar",
            "image_label": "Buddha statue at Hussain Sagar lake; area reference"
          },
          {
            "destination": "Hyderabad",
            "title": "Hyderabadi dinner",
            "description": "Confirmed local restaurant required, dietary preferences accommodated where available"
          }
        ]
      }
    ],
    "notes": "Central-city 08:00–20:00 planning window, optional waterfront if feasible; sample tasting portions, no supplier promise. Essential meals included as planning allowance.",
    "image_key": "hyderabad"
  },
  {
    "slug": "bhadrachalam-papikondalu",
    "title": "Bhadrachalam & Papikondalu Godavari Cruise",
    "region": "Telangana",
    "destination": "bhadrachalam",
    "place": "Bhadrachalam & Godavari",
    "pickup": "Hyderabad",
    "end": "Hyderabad",
    "prices": [
      6499,
      9499,
      14999
    ],
    "route": [
      "Hyderabad",
      "Bhadrachalam",
      "Pochavaram",
      "Papikondalu",
      "Bhadrachalam",
      "Parnasala",
      "Hyderabad"
    ],
    "days": [
      {
        "title": "Road to Bhadrachalam",
        "overnight": "Bhadrachalam",
        "places": [
          {
            "destination": "Bhadrachalam",
            "title": "Sri Sita Ramachandra Swamy Temple",
            "description": "Temple visit if opening and queue conditions permit",
            "image_key": "bhadrachalam-temple",
            "image_label": "Sri Rama Temple gopuram, Bhadrachalam"
          },
          {
            "destination": "Bhadrachalam",
            "title": "Godavari waterfront",
            "description": "Riverbank precinct; no unsafe bathing"
          }
        ],
        "day": 1,
        "activities": [
          "Sri Sita Ramachandra Swamy Temple",
          "Godavari waterfront"
        ],
        "sights": [
          {
            "destination": "Bhadrachalam",
            "title": "Sri Sita Ramachandra Swamy Temple",
            "description": "Temple visit if opening and queue conditions permit",
            "image_key": "bhadrachalam-temple",
            "image_label": "Sri Rama Temple gopuram, Bhadrachalam"
          },
          {
            "destination": "Bhadrachalam",
            "title": "Godavari waterfront",
            "description": "Riverbank precinct; no unsafe bathing"
          }
        ]
      },
      {
        "title": "Papikondalu cruise day",
        "overnight": "Bhadrachalam",
        "places": [
          {
            "destination": "Pochavaram",
            "title": "Pochavaram ferry point",
            "description": "Licensed vessel boarding after operator confirmation"
          },
          {
            "destination": "Papikondalu",
            "title": "Papikondalu Godavari cruise",
            "description": "Shared licensed vessel planning allowance; actual boat, boarding and operations must be confirmed",
            "image_key": "papi-boating",
            "image_label": "Boat on the Godavari near Papikondalu; reference only"
          },
          {
            "destination": "Papikondalu",
            "title": "Papi Hills Godavari gorge",
            "description": "Core shared cruise ticket allowance in every tier; operation subject to permissions and water conditions",
            "image_key": "papi-godavari",
            "image_label": "Papikondalu Godavari gorge"
          },
          {
            "destination": "Perantalapalli",
            "title": "Perantalapalli Ashram",
            "description": "Planned boat halt if included and authorized"
          }
        ],
        "day": 2,
        "activities": [
          "Pochavaram ferry point",
          "Papikondalu Godavari cruise",
          "Papi Hills Godavari gorge",
          "Perantalapalli Ashram"
        ],
        "sights": [
          {
            "destination": "Pochavaram",
            "title": "Pochavaram ferry point",
            "description": "Licensed vessel boarding after operator confirmation"
          },
          {
            "destination": "Papikondalu",
            "title": "Papikondalu Godavari cruise",
            "description": "Shared licensed vessel planning allowance; actual boat, boarding and operations must be confirmed",
            "image_key": "papi-boating",
            "image_label": "Boat on the Godavari near Papikondalu; reference only"
          },
          {
            "destination": "Papikondalu",
            "title": "Papi Hills Godavari gorge",
            "description": "Core shared cruise ticket allowance in every tier; operation subject to permissions and water conditions",
            "image_key": "papi-godavari",
            "image_label": "Papikondalu Godavari gorge"
          },
          {
            "destination": "Perantalapalli",
            "title": "Perantalapalli Ashram",
            "description": "Planned boat halt if included and authorized"
          }
        ]
      },
      {
        "title": "Parnasala and return",
        "overnight": "None",
        "places": [
          {
            "destination": "Parnasala",
            "title": "Parnasala temple precinct",
            "description": "Morning visit before long return road transfer"
          }
        ],
        "day": 3,
        "activities": [
          "Parnasala temple precinct"
        ],
        "sights": [
          {
            "destination": "Parnasala",
            "title": "Parnasala temple precinct",
            "description": "Morning visit before long return road transfer"
          }
        ]
      }
    ],
    "notes": "Boat operation, ticket, safety and river conditions must be confirmed; no cruise substitute without agreement. Shared cruise breakfast/lunch may form part of ticket; optional private daily meal allowance covers remaining meal needs and is a planning estimate, not cash-back.",
    "image_key": "papi-godavari"
  },
  {
    "slug": "tamil-nadu-sacred-trails",
    "title": "Tamil Nadu Sacred Trails & Southern Coast",
    "region": "Tamil Nadu",
    "destination": "chennai",
    "place": "Chennai & sacred southern coast",
    "pickup": "Chennai",
    "end": "Kanyakumari",
    "prices": [
      18999,
      28999,
      42999
    ],
    "route": [
      "Chennai",
      "Kanchipuram",
      "Vellore",
      "Tiruvannamalai",
      "Palani",
      "Madurai",
      "Rameswaram",
      "Kanyakumari"
    ],
    "days": [
      {
        "title": "Chennai arrival and temple town",
        "overnight": "Kanchipuram",
        "places": [
          {
            "destination": "Chennai",
            "title": "Kapaleeshwarar Temple",
            "description": "Temple precinct subject to visitor rules"
          },
          {
            "destination": "Chennai",
            "title": "Marina shoreline",
            "description": "Short shore visit if day travel allows"
          }
        ],
        "day": 1,
        "activities": [
          "Kapaleeshwarar Temple",
          "Marina shoreline"
        ],
        "sights": [
          {
            "destination": "Chennai",
            "title": "Kapaleeshwarar Temple",
            "description": "Temple precinct subject to visitor rules"
          },
          {
            "destination": "Chennai",
            "title": "Marina shoreline",
            "description": "Short shore visit if day travel allows"
          }
        ]
      },
      {
        "title": "Kanchipuram to Vellore",
        "overnight": "Vellore",
        "places": [
          {
            "destination": "Kanchipuram",
            "title": "Kamakshi Amman Temple",
            "description": "Queue and opening conditions apply"
          },
          {
            "destination": "Vellore",
            "title": "Sripuram Golden Temple",
            "description": "Temple access and dress requirements"
          }
        ],
        "day": 2,
        "activities": [
          "Kamakshi Amman Temple",
          "Sripuram Golden Temple"
        ],
        "sights": [
          {
            "destination": "Kanchipuram",
            "title": "Kamakshi Amman Temple",
            "description": "Queue and opening conditions apply"
          },
          {
            "destination": "Vellore",
            "title": "Sripuram Golden Temple",
            "description": "Temple access and dress requirements"
          }
        ]
      },
      {
        "title": "Arunachala temple town",
        "overnight": "Tiruvannamalai",
        "places": [
          {
            "destination": "Tiruvannamalai",
            "title": "Arunachaleswarar Temple",
            "description": "Visit temple precinct; full Girivalam not compulsory",
            "image_key": "arunachaleswarar",
            "image_label": "Arunachaleswarar Temple overview from Red Mountain"
          }
        ],
        "day": 3,
        "activities": [
          "Arunachaleswarar Temple"
        ],
        "sights": [
          {
            "destination": "Tiruvannamalai",
            "title": "Arunachaleswarar Temple",
            "description": "Visit temple precinct; full Girivalam not compulsory",
            "image_key": "arunachaleswarar",
            "image_label": "Arunachaleswarar Temple overview from Red Mountain"
          }
        ]
      },
      {
        "title": "Palani transfer",
        "overnight": "Palani",
        "places": [
          {
            "destination": "Palani",
            "title": "Dhandayuthapani Swamy Temple",
            "description": "Hill access if daylight and darshan capacity permit; morning fallback next day",
            "image_key": "palani-temple",
            "image_label": "Palani temple-area tower detail; exact main shrine not identified"
          }
        ],
        "day": 4,
        "activities": [
          "Dhandayuthapani Swamy Temple"
        ],
        "sights": [
          {
            "destination": "Palani",
            "title": "Dhandayuthapani Swamy Temple",
            "description": "Hill access if daylight and darshan capacity permit; morning fallback next day",
            "image_key": "palani-temple",
            "image_label": "Palani temple-area tower detail; exact main shrine not identified"
          }
        ]
      },
      {
        "title": "Madurai heritage",
        "overnight": "Madurai",
        "places": [
          {
            "destination": "Madurai",
            "title": "Meenakshi Amman Temple",
            "description": "Temple precinct; rituals and queues may affect access",
            "image_key": "madurai",
            "image_label": "Meenakshi Amman Temple"
          }
        ],
        "day": 5,
        "activities": [
          "Meenakshi Amman Temple"
        ],
        "sights": [
          {
            "destination": "Madurai",
            "title": "Meenakshi Amman Temple",
            "description": "Temple precinct; rituals and queues may affect access",
            "image_key": "madurai",
            "image_label": "Meenakshi Amman Temple"
          }
        ]
      },
      {
        "title": "Rameswaram sacred coast",
        "overnight": "Rameswaram",
        "places": [
          {
            "destination": "Pamban",
            "title": "Pamban road bridge",
            "description": "Scenic road crossing; no stopping",
            "image_key": "pamban-bridge",
            "image_label": "Pamban road and historic rail crossings photographed in 2022; not the current rail bridge"
          },
          {
            "destination": "Rameswaram",
            "title": "Ramanathaswamy Temple",
            "description": "Temple precinct and access rules",
            "image_key": "ramanathaswamy",
            "image_label": "Ramanathaswamy Temple"
          },
          {
            "destination": "Rameswaram",
            "title": "Agni Theertham",
            "description": "Coastal sacred precinct; water safety restrictions"
          }
        ],
        "day": 6,
        "activities": [
          "Pamban road bridge",
          "Ramanathaswamy Temple",
          "Agni Theertham"
        ],
        "sights": [
          {
            "destination": "Pamban",
            "title": "Pamban road bridge",
            "description": "Scenic road crossing; no stopping",
            "image_key": "pamban-bridge",
            "image_label": "Pamban road and historic rail crossings photographed in 2022; not the current rail bridge"
          },
          {
            "destination": "Rameswaram",
            "title": "Ramanathaswamy Temple",
            "description": "Temple precinct and access rules",
            "image_key": "ramanathaswamy",
            "image_label": "Ramanathaswamy Temple"
          },
          {
            "destination": "Rameswaram",
            "title": "Agni Theertham",
            "description": "Coastal sacred precinct; water safety restrictions"
          }
        ]
      },
      {
        "title": "Southern tip onward",
        "overnight": "None",
        "places": [
          {
            "destination": "Kanyakumari",
            "title": "Bhagavathy Amman Temple",
            "description": "Temple precinct only if late transfer allows"
          },
          {
            "destination": "Kanyakumari",
            "title": "Kanyakumari shoreline",
            "description": "Coast if access and daylight permit; ferry not included on this compressed day",
            "image_key": "kanyakumari-coast",
            "image_label": "Kanyakumari coastline with memorial and Thiruvalluvar statue"
          }
        ],
        "day": 7,
        "activities": [
          "Bhagavathy Amman Temple",
          "Kanyakumari shoreline"
        ],
        "sights": [
          {
            "destination": "Kanyakumari",
            "title": "Bhagavathy Amman Temple",
            "description": "Temple precinct only if late transfer allows"
          },
          {
            "destination": "Kanyakumari",
            "title": "Kanyakumari shoreline",
            "description": "Coast if access and daylight permit; ferry not included on this compressed day",
            "image_key": "kanyakumari-coast",
            "image_label": "Kanyakumari coastline with memorial and Thiruvalluvar statue"
          }
        ]
      }
    ],
    "notes": "Seven local route days, one-way; Hyderabad access and home return add separately quoted travel/time. Long transfers and temple queues may require tradeoffs; no Dhanushkodi/ferry guarantee on final day.",
    "image_key": "madurai"
  },
  {
    "slug": "tamil-nadu-temple-coast",
    "title": "Tamil Nadu Temple & Coast Highlights",
    "region": "Tamil Nadu",
    "destination": "madurai",
    "place": "Madurai & southern coast",
    "pickup": "Madurai",
    "end": "Kanyakumari",
    "prices": [
      10999,
      15999,
      23999
    ],
    "route": [
      "Madurai",
      "Palani",
      "Madurai",
      "Rameswaram",
      "Dhanushkodi",
      "Kanyakumari"
    ],
    "days": [
      {
        "title": "Palani and Madurai arrival",
        "overnight": "Madurai",
        "places": [
          {
            "destination": "Palani",
            "title": "Palani Murugan Temple",
            "description": "Hill access subject to queue and opening; early start required",
            "image_key": "palani-temple",
            "image_label": "Palani temple-area tower detail; exact main shrine not identified"
          },
          {
            "destination": "Madurai",
            "title": "Meenakshi Amman Temple",
            "description": "Evening entry if feasible, otherwise early next day",
            "image_key": "madurai",
            "image_label": "Meenakshi Amman Temple"
          }
        ],
        "day": 1,
        "activities": [
          "Palani Murugan Temple",
          "Meenakshi Amman Temple"
        ],
        "sights": [
          {
            "destination": "Palani",
            "title": "Palani Murugan Temple",
            "description": "Hill access subject to queue and opening; early start required",
            "image_key": "palani-temple",
            "image_label": "Palani temple-area tower detail; exact main shrine not identified"
          },
          {
            "destination": "Madurai",
            "title": "Meenakshi Amman Temple",
            "description": "Evening entry if feasible, otherwise early next day",
            "image_key": "madurai",
            "image_label": "Meenakshi Amman Temple"
          }
        ]
      },
      {
        "title": "Rameswaram sacred shoreline",
        "overnight": "Rameswaram",
        "places": [
          {
            "destination": "Pamban",
            "title": "Pamban road bridge",
            "description": "Drive across the bridge",
            "image_key": "pamban-bridge",
            "image_label": "Pamban road and historic rail crossings photographed in 2022; not the current rail bridge"
          },
          {
            "destination": "Rameswaram",
            "title": "Ramanathaswamy Temple",
            "description": "Access and dress rules",
            "image_key": "ramanathaswamy",
            "image_label": "Ramanathaswamy Temple"
          },
          {
            "destination": "Rameswaram",
            "title": "Agni Theertham",
            "description": "Coastal precinct; no unsafe bathing"
          }
        ],
        "day": 2,
        "activities": [
          "Pamban road bridge",
          "Ramanathaswamy Temple",
          "Agni Theertham"
        ],
        "sights": [
          {
            "destination": "Pamban",
            "title": "Pamban road bridge",
            "description": "Drive across the bridge",
            "image_key": "pamban-bridge",
            "image_label": "Pamban road and historic rail crossings photographed in 2022; not the current rail bridge"
          },
          {
            "destination": "Rameswaram",
            "title": "Ramanathaswamy Temple",
            "description": "Access and dress rules",
            "image_key": "ramanathaswamy",
            "image_label": "Ramanathaswamy Temple"
          },
          {
            "destination": "Rameswaram",
            "title": "Agni Theertham",
            "description": "Coastal precinct; no unsafe bathing"
          }
        ]
      },
      {
        "title": "Dhanushkodi to southern tip",
        "overnight": "Kanyakumari",
        "places": [
          {
            "destination": "Dhanushkodi",
            "title": "Dhanushkodi viewpoint",
            "description": "Access and weather dependent",
            "image_key": "rameswaram",
            "image_label": "Dhanushkodi viewpoint",
            "gallery_photos": [
              {
                "image_key": "dhanushkodi-beach",
                "image_label": "Dhanushkodi sandy coastline"
              }
            ]
          }
        ],
        "day": 3,
        "activities": [
          "Dhanushkodi viewpoint"
        ],
        "sights": [
          {
            "destination": "Dhanushkodi",
            "title": "Dhanushkodi viewpoint",
            "description": "Access and weather dependent",
            "image_key": "rameswaram",
            "image_label": "Dhanushkodi viewpoint",
            "gallery_photos": [
              {
                "image_key": "dhanushkodi-beach",
                "image_label": "Dhanushkodi sandy coastline"
              }
            ]
          }
        ]
      },
      {
        "title": "Kanyakumari coast and onward",
        "overnight": "None",
        "places": [
          {
            "destination": "Kanyakumari",
            "title": "Bhagavathy Amman Temple",
            "description": "Temple access subject to operation"
          },
          {
            "destination": "Kanyakumari",
            "title": "Vivekananda Rock Memorial and Thiruvalluvar statue",
            "description": "Licensed ferry only if tickets, weather and operations confirmed",
            "image_key": "vivekananda-rock",
            "image_label": "Vivekananda Rock Memorial entrance"
          },
          {
            "destination": "Kanyakumari",
            "title": "Southern coast sunrise",
            "description": "Weather and daylight dependent",
            "image_key": "kanyakumari-coast",
            "image_label": "Kanyakumari coastline with memorial and Thiruvalluvar statue; destination reference, not sunrise"
          }
        ],
        "day": 4,
        "activities": [
          "Bhagavathy Amman Temple",
          "Vivekananda Rock Memorial and Thiruvalluvar statue",
          "Southern coast sunrise"
        ],
        "sights": [
          {
            "destination": "Kanyakumari",
            "title": "Bhagavathy Amman Temple",
            "description": "Temple access subject to operation"
          },
          {
            "destination": "Kanyakumari",
            "title": "Vivekananda Rock Memorial and Thiruvalluvar statue",
            "description": "Licensed ferry only if tickets, weather and operations confirmed",
            "image_key": "vivekananda-rock",
            "image_label": "Vivekananda Rock Memorial entrance"
          },
          {
            "destination": "Kanyakumari",
            "title": "Southern coast sunrise",
            "description": "Weather and daylight dependent",
            "image_key": "kanyakumari-coast",
            "image_label": "Kanyakumari coastline with memorial and Thiruvalluvar statue; destination reference, not sunrise"
          }
        ]
      }
    ],
    "notes": "Four local days, one-way; Hyderabad-origin legs separately add time/cost. Palani and Dhanushkodi may require schedule adjustment; ferry conditional.",
    "image_key": "madurai"
  },
  {
    "slug": "ooty-coonoor-nilgiris",
    "title": "Ooty & Coonoor: Nilgiri Mountain Escape",
    "region": "Tamil Nadu",
    "destination": "ooty",
    "place": "Ooty & Coonoor",
    "pickup": "Coimbatore",
    "end": "Coimbatore",
    "prices": [
      6999,
      10499,
      15999
    ],
    "route": [
      "Coimbatore",
      "Ooty",
      "Coonoor",
      "Ooty",
      "Coimbatore"
    ],
    "days": [
      {
        "title": "Ooty arrival",
        "overnight": "Ooty",
        "places": [
          {
            "destination": "Ooty",
            "title": "Government Botanical Garden",
            "description": "Opening and admission subject to confirmation",
            "image_key": "ooty-botanical",
            "image_label": "Ooty Government Botanical Gardens lawn"
          },
          {
            "destination": "Ooty",
            "title": "Ooty Lake",
            "description": "Waterside stroll; boating is optional and condition-dependent"
          }
        ],
        "day": 1,
        "activities": [
          "Government Botanical Garden",
          "Ooty Lake"
        ],
        "sights": [
          {
            "destination": "Ooty",
            "title": "Government Botanical Garden",
            "description": "Opening and admission subject to confirmation",
            "image_key": "ooty-botanical",
            "image_label": "Ooty Government Botanical Gardens lawn"
          },
          {
            "destination": "Ooty",
            "title": "Ooty Lake",
            "description": "Waterside stroll; boating is optional and condition-dependent"
          }
        ]
      },
      {
        "title": "Coonoor tea hills",
        "overnight": "Ooty",
        "places": [
          {
            "destination": "Coonoor",
            "title": "Sim's Park",
            "description": "Garden visit subject to opening",
            "image_key": "sims-park",
            "image_label": "Sim's Park, Coonoor"
          },
          {
            "destination": "Coonoor",
            "title": "Coonoor tea estate",
            "description": "Scenic estate area; host access subject to permission"
          },
          {
            "destination": "Coonoor",
            "title": "Lamb's Rock / Dolphin's Nose viewpoint",
            "description": "Choose accessible viewpoint with visibility and traffic in mind"
          },
          {
            "destination": "Coonoor",
            "title": "Coonoor heritage railway station",
            "description": "Optional station visit subject to access and time. Actual train travel not included unless separately confirmed; road route remains planned.",
            "image_key": "ooty-train",
            "image_label": "Actual Nilgiri Mountain Railway train at Coonoor station"
          }
        ],
        "day": 2,
        "activities": [
          "Sim's Park",
          "Coonoor tea estate",
          "Lamb's Rock / Dolphin's Nose viewpoint",
          "Coonoor heritage railway station"
        ],
        "sights": [
          {
            "destination": "Coonoor",
            "title": "Sim's Park",
            "description": "Garden visit subject to opening",
            "image_key": "sims-park",
            "image_label": "Sim's Park, Coonoor"
          },
          {
            "destination": "Coonoor",
            "title": "Coonoor tea estate",
            "description": "Scenic estate area; host access subject to permission"
          },
          {
            "destination": "Coonoor",
            "title": "Lamb's Rock / Dolphin's Nose viewpoint",
            "description": "Choose accessible viewpoint with visibility and traffic in mind"
          },
          {
            "destination": "Coonoor",
            "title": "Coonoor heritage railway station",
            "description": "Optional station visit subject to access and time. Actual train travel not included unless separately confirmed; road route remains planned.",
            "image_key": "ooty-train",
            "image_label": "Actual Nilgiri Mountain Railway train at Coonoor station"
          }
        ]
      },
      {
        "title": "Doddabetta and return",
        "overnight": "None",
        "places": [
          {
            "destination": "Ooty",
            "title": "Doddabetta Peak viewpoint",
            "description": "Road access and weather permitting",
            "image_key": "doddabetta",
            "image_label": "View from Doddabetta, Ooty"
          },
          {
            "destination": "Ooty",
            "title": "Rose Garden",
            "description": "Optional if onward transfer allows"
          }
        ],
        "day": 3,
        "activities": [
          "Doddabetta Peak viewpoint",
          "Rose Garden"
        ],
        "sights": [
          {
            "destination": "Ooty",
            "title": "Doddabetta Peak viewpoint",
            "description": "Road access and weather permitting",
            "image_key": "doddabetta",
            "image_label": "View from Doddabetta, Ooty"
          },
          {
            "destination": "Ooty",
            "title": "Rose Garden",
            "description": "Optional if onward transfer allows"
          }
        ]
      }
    ],
    "notes": "Three local days; vehicle e-pass requirements and hill route conditions apply. Heritage rail is not included unless actual reserved seats confirmed; road alternative. Hyderabad legs separately quoted.",
    "image_key": "ooty-train"
  },
  {
    "slug": "kodaikanal-lakes-forests",
    "title": "Kodaikanal Lakes & Forests",
    "region": "Tamil Nadu",
    "destination": "kodaikanal",
    "place": "Kodaikanal",
    "pickup": "Madurai",
    "end": "Madurai",
    "prices": [
      6499,
      10999,
      15999
    ],
    "route": [
      "Madurai",
      "Kodaikanal",
      "Madurai"
    ],
    "days": [
      {
        "title": "Hill arrival",
        "overnight": "Kodaikanal",
        "places": [
          {
            "destination": "Kodaikanal",
            "title": "Silver Cascade viewpoint",
            "description": "Roadside view only when safe"
          },
          {
            "destination": "Kodaikanal",
            "title": "Kodaikanal Lake",
            "description": "Lake promenade and optional cycling when open",
            "image_key": "kodaikanal-lake",
            "image_label": "Kodaikanal Lake"
          }
        ],
        "day": 1,
        "activities": [
          "Silver Cascade viewpoint",
          "Kodaikanal Lake"
        ],
        "sights": [
          {
            "destination": "Kodaikanal",
            "title": "Silver Cascade viewpoint",
            "description": "Roadside view only when safe"
          },
          {
            "destination": "Kodaikanal",
            "title": "Kodaikanal Lake",
            "description": "Lake promenade and optional cycling when open",
            "image_key": "kodaikanal-lake",
            "image_label": "Kodaikanal Lake"
          }
        ]
      },
      {
        "title": "Forest and viewpoints",
        "overnight": "Kodaikanal",
        "places": [
          {
            "destination": "Kodaikanal",
            "title": "Coaker's Walk",
            "description": "Opening and weather permitting",
            "image_key": "coakers-walk",
            "image_label": "Panorama from Coaker's Walk, Kodaikanal"
          },
          {
            "destination": "Kodaikanal",
            "title": "Bryant Park",
            "description": "Garden access subject to opening"
          },
          {
            "destination": "Kodaikanal",
            "title": "Pillar Rocks",
            "description": "Viewpoint only when visibility and safety allow",
            "image_key": "pillar-rocks",
            "image_label": "Pillar Rocks, Kodaikanal"
          },
          {
            "destination": "Kodaikanal",
            "title": "Pine Forest",
            "description": "Designated visitor areas only",
            "image_key": "kodai-forest",
            "image_label": "Foggy woodland in Kodaikanal; area reference, not a specific named trail"
          },
          {
            "destination": "Kodaikanal",
            "title": "Guna Caves exterior",
            "description": "Authorized exterior only; no hazardous cave or cliff access"
          }
        ],
        "day": 2,
        "activities": [
          "Coaker's Walk",
          "Bryant Park",
          "Pillar Rocks",
          "Pine Forest",
          "Guna Caves exterior"
        ],
        "sights": [
          {
            "destination": "Kodaikanal",
            "title": "Coaker's Walk",
            "description": "Opening and weather permitting",
            "image_key": "coakers-walk",
            "image_label": "Panorama from Coaker's Walk, Kodaikanal"
          },
          {
            "destination": "Kodaikanal",
            "title": "Bryant Park",
            "description": "Garden access subject to opening"
          },
          {
            "destination": "Kodaikanal",
            "title": "Pillar Rocks",
            "description": "Viewpoint only when visibility and safety allow",
            "image_key": "pillar-rocks",
            "image_label": "Pillar Rocks, Kodaikanal"
          },
          {
            "destination": "Kodaikanal",
            "title": "Pine Forest",
            "description": "Designated visitor areas only",
            "image_key": "kodai-forest",
            "image_label": "Foggy woodland in Kodaikanal; area reference, not a specific named trail"
          },
          {
            "destination": "Kodaikanal",
            "title": "Guna Caves exterior",
            "description": "Authorized exterior only; no hazardous cave or cliff access"
          }
        ]
      },
      {
        "title": "Local temple and return",
        "overnight": "None",
        "places": [
          {
            "destination": "Kodaikanal",
            "title": "Kurinji Andavar Temple",
            "description": "Shrine visit subject to rules"
          }
        ],
        "day": 3,
        "activities": [
          "Kurinji Andavar Temple"
        ],
        "sights": [
          {
            "destination": "Kodaikanal",
            "title": "Kurinji Andavar Temple",
            "description": "Shrine visit subject to rules"
          }
        ]
      }
    ],
    "notes": "Three local days, vehicle e-pass and weather rules apply; Hyderabad access separate, no unlicensed trail or cave entry.",
    "image_key": "kodaikanal-lake"
  },
  {
    "slug": "kerala-grand-journey",
    "title": "Kerala Grand Journey: Tea Hills, Backwaters & South Coast",
    "region": "Kerala",
    "destination": "munnar",
    "place": "Munnar & Kerala circuit",
    "pickup": "Kochi",
    "end": "Thiruvananthapuram",
    "prices": [
      19999,
      26999,
      41999
    ],
    "route": [
      "Kochi",
      "Munnar",
      "Thekkady",
      "Alappuzha",
      "Varkala",
      "Kovalam",
      "Thiruvananthapuram"
    ],
    "days": [
      {
        "title": "Kochi heritage",
        "overnight": "Kochi",
        "places": [
          {
            "destination": "Kochi",
            "title": "Fort Kochi Chinese fishing nets",
            "description": "Public waterfront and heritage lanes",
            "image_key": "kochi-fishing-nets",
            "image_label": "Chinese fishing nets, Fort Kochi"
          }
        ],
        "day": 1,
        "activities": [
          "Fort Kochi Chinese fishing nets"
        ],
        "sights": [
          {
            "destination": "Kochi",
            "title": "Fort Kochi Chinese fishing nets",
            "description": "Public waterfront and heritage lanes",
            "image_key": "kochi-fishing-nets",
            "image_label": "Chinese fishing nets, Fort Kochi"
          }
        ]
      },
      {
        "title": "Into tea hills",
        "overnight": "Munnar",
        "places": [
          {
            "destination": "Cheeyappara",
            "title": "Cheeyappara waterfall viewpoint",
            "description": "Safe roadside viewing only"
          },
          {
            "destination": "Munnar",
            "title": "Tea landscape",
            "description": "Tea hills and viewpoints",
            "image_key": "munnar",
            "image_label": "Tea landscape"
          }
        ],
        "day": 2,
        "activities": [
          "Cheeyappara waterfall viewpoint",
          "Tea landscape"
        ],
        "sights": [
          {
            "destination": "Cheeyappara",
            "title": "Cheeyappara waterfall viewpoint",
            "description": "Safe roadside viewing only"
          },
          {
            "destination": "Munnar",
            "title": "Tea landscape",
            "description": "Tea hills and viewpoints",
            "image_key": "munnar",
            "image_label": "Tea landscape"
          }
        ]
      },
      {
        "title": "Munnar exploration",
        "overnight": "Munnar",
        "places": [
          {
            "destination": "Munnar",
            "title": "Tea Museum",
            "description": "Opening and admission apply"
          },
          {
            "destination": "Mattupetty",
            "title": "Mattupetty Dam",
            "description": "Reservoir scenery",
            "image_key": "mattupetty-dam",
            "image_label": "Mattupetty Dam"
          },
          {
            "destination": "Munnar",
            "title": "Echo Point",
            "description": "Optional if access and time allow"
          }
        ],
        "day": 3,
        "activities": [
          "Tea Museum",
          "Mattupetty Dam",
          "Echo Point"
        ],
        "sights": [
          {
            "destination": "Munnar",
            "title": "Tea Museum",
            "description": "Opening and admission apply"
          },
          {
            "destination": "Mattupetty",
            "title": "Mattupetty Dam",
            "description": "Reservoir scenery",
            "image_key": "mattupetty-dam",
            "image_label": "Mattupetty Dam"
          },
          {
            "destination": "Munnar",
            "title": "Echo Point",
            "description": "Optional if access and time allow"
          }
        ]
      },
      {
        "title": "Spice country",
        "overnight": "Thekkady",
        "places": [
          {
            "destination": "Kumily",
            "title": "Spice market area",
            "description": "Local spice culture"
          },
          {
            "destination": "Thekkady",
            "title": "Periyar lake",
            "description": "Lake scenery; boat optional with actual permission",
            "image_key": "thekkady",
            "image_label": "Periyar lake"
          }
        ],
        "day": 4,
        "activities": [
          "Spice market area",
          "Periyar lake"
        ],
        "sights": [
          {
            "destination": "Kumily",
            "title": "Spice market area",
            "description": "Local spice culture"
          },
          {
            "destination": "Thekkady",
            "title": "Periyar lake",
            "description": "Lake scenery; boat optional with actual permission",
            "image_key": "thekkady",
            "image_label": "Periyar lake"
          }
        ]
      },
      {
        "title": "Houseboat backwaters",
        "overnight": "Houseboat, Alappuzha",
        "places": [
          {
            "destination": "Alappuzha",
            "title": "Alappuzha backwaters",
            "description": "Licensed houseboat overnight core allowance, subject to vessel confirmation",
            "image_key": "alappuzha-houseboats",
            "image_label": "Actual Alappuzha houseboat moorings; not the proposed contracted vessel"
          },
          {
            "destination": "Kuttanad",
            "title": "Kuttanad backwaters",
            "description": "Canals and paddy field views according to permitted boat route",
            "image_key": "kuttanad",
            "image_label": "Kuttanad backwater palm landscape"
          }
        ],
        "day": 5,
        "activities": [
          "Alappuzha backwaters",
          "Kuttanad backwaters"
        ],
        "sights": [
          {
            "destination": "Alappuzha",
            "title": "Alappuzha backwaters",
            "description": "Licensed houseboat overnight core allowance, subject to vessel confirmation",
            "image_key": "alappuzha-houseboats",
            "image_label": "Actual Alappuzha houseboat moorings; not the proposed contracted vessel"
          },
          {
            "destination": "Kuttanad",
            "title": "Kuttanad backwaters",
            "description": "Canals and paddy field views according to permitted boat route",
            "image_key": "kuttanad",
            "image_label": "Kuttanad backwater palm landscape"
          }
        ]
      },
      {
        "title": "Coast and cliff",
        "overnight": "Kovalam",
        "places": [
          {
            "destination": "Varkala",
            "title": "Varkala Cliff",
            "description": "Public designated coastal walk; weather and safety conditions",
            "image_key": "varkala-cliff",
            "image_label": "Varkala shoreline viewed from cliff"
          },
          {
            "destination": "Kovalam",
            "title": "Kovalam Beach",
            "description": "Coastal scenery, no unsafe swimming",
            "image_key": "kovalam-beach",
            "image_label": "Kovalam beach and lighthouse"
          }
        ],
        "day": 6,
        "activities": [
          "Varkala Cliff",
          "Kovalam Beach"
        ],
        "sights": [
          {
            "destination": "Varkala",
            "title": "Varkala Cliff",
            "description": "Public designated coastal walk; weather and safety conditions",
            "image_key": "varkala-cliff",
            "image_label": "Varkala shoreline viewed from cliff"
          },
          {
            "destination": "Kovalam",
            "title": "Kovalam Beach",
            "description": "Coastal scenery, no unsafe swimming",
            "image_key": "kovalam-beach",
            "image_label": "Kovalam beach and lighthouse"
          }
        ]
      },
      {
        "title": "Thiruvananthapuram onward",
        "overnight": "None",
        "places": [
          {
            "destination": "Thiruvananthapuram",
            "title": "Padmanabhaswamy Temple precinct",
            "description": "Exterior/eligible visitor access and dress restrictions",
            "image_key": "padmanabhaswamy",
            "image_label": "Padmanabhaswamy Temple reflected at night"
          }
        ],
        "day": 7,
        "activities": [
          "Padmanabhaswamy Temple precinct"
        ],
        "sights": [
          {
            "destination": "Thiruvananthapuram",
            "title": "Padmanabhaswamy Temple precinct",
            "description": "Exterior/eligible visitor access and dress restrictions",
            "image_key": "padmanabhaswamy",
            "image_label": "Padmanabhaswamy Temple reflected at night"
          }
        ]
      }
    ],
    "notes": "Seven local days, one-way; Hyderabad legs separately extend travel time. Licensed houseboat/vessel and bundled meals must be confirmed; no silent substitution, wildlife guarantee, or duplicate confirmed charges. Meal allowance illustrative for remaining daily needs.",
    "image_key": "munnar"
  },
  {
    "slug": "kerala-hills-houseboat",
    "title": "Kerala Hills & Houseboat Highlights",
    "region": "Kerala",
    "destination": "munnar",
    "place": "Munnar & Kerala circuit",
    "pickup": "Kochi",
    "end": "Kochi",
    "prices": [
      10999,
      15499,
      22999
    ],
    "route": [
      "Kochi",
      "Munnar",
      "Alappuzha",
      "Kochi"
    ],
    "days": [
      {
        "title": "Kochi to Munnar",
        "overnight": "Munnar",
        "places": [
          {
            "destination": "Munnar",
            "title": "Tea landscape",
            "description": "Tea hills and scenic viewpoints",
            "image_key": "munnar",
            "image_label": "Tea landscape"
          }
        ],
        "day": 1,
        "activities": [
          "Tea landscape"
        ],
        "sights": [
          {
            "destination": "Munnar",
            "title": "Tea landscape",
            "description": "Tea hills and scenic viewpoints",
            "image_key": "munnar",
            "image_label": "Tea landscape"
          }
        ]
      },
      {
        "title": "Tea and reservoir",
        "overnight": "Munnar",
        "places": [
          {
            "destination": "Munnar",
            "title": "Tea Museum",
            "description": "Opening hours apply"
          },
          {
            "destination": "Mattupetty",
            "title": "Mattupetty Dam",
            "description": "Reservoir views",
            "image_key": "mattupetty-dam",
            "image_label": "Mattupetty Dam"
          },
          {
            "destination": "Munnar",
            "title": "Echo Point",
            "description": "Weather and access permitting"
          }
        ],
        "day": 2,
        "activities": [
          "Tea Museum",
          "Mattupetty Dam",
          "Echo Point"
        ],
        "sights": [
          {
            "destination": "Munnar",
            "title": "Tea Museum",
            "description": "Opening hours apply"
          },
          {
            "destination": "Mattupetty",
            "title": "Mattupetty Dam",
            "description": "Reservoir views",
            "image_key": "mattupetty-dam",
            "image_label": "Mattupetty Dam"
          },
          {
            "destination": "Munnar",
            "title": "Echo Point",
            "description": "Weather and access permitting"
          }
        ]
      },
      {
        "title": "Houseboat overnight",
        "overnight": "Houseboat, Alappuzha",
        "places": [
          {
            "destination": "Alappuzha",
            "title": "Alappuzha backwaters",
            "description": "Licensed houseboat overnight core allowance, subject to confirmation",
            "image_key": "alappuzha-houseboats",
            "image_label": "Actual Alappuzha houseboat moorings; not the proposed contracted vessel"
          },
          {
            "destination": "Kuttanad",
            "title": "Kuttanad canals",
            "description": "Permitted canal route and rural landscape",
            "image_key": "kuttanad",
            "image_label": "Kuttanad backwater palm landscape"
          }
        ],
        "day": 3,
        "activities": [
          "Alappuzha backwaters",
          "Kuttanad canals"
        ],
        "sights": [
          {
            "destination": "Alappuzha",
            "title": "Alappuzha backwaters",
            "description": "Licensed houseboat overnight core allowance, subject to confirmation",
            "image_key": "alappuzha-houseboats",
            "image_label": "Actual Alappuzha houseboat moorings; not the proposed contracted vessel"
          },
          {
            "destination": "Kuttanad",
            "title": "Kuttanad canals",
            "description": "Permitted canal route and rural landscape",
            "image_key": "kuttanad",
            "image_label": "Kuttanad backwater palm landscape"
          }
        ]
      },
      {
        "title": "Kochi return",
        "overnight": "None",
        "places": [
          {
            "destination": "Kochi",
            "title": "Fort Kochi heritage lanes",
            "description": "Short visit only if onward travel permits"
          }
        ],
        "day": 4,
        "activities": [
          "Fort Kochi heritage lanes"
        ],
        "sights": [
          {
            "destination": "Kochi",
            "title": "Fort Kochi heritage lanes",
            "description": "Short visit only if onward travel permits"
          }
        ]
      }
    ],
    "notes": "Four local days; Hyderabad access separate, do not promise houseboat availability. Boat meals bundled where verified; optional meal allowance estimate covers remaining needs.",
    "image_key": "munnar"
  },
  {
    "slug": "karnataka-grand-circuit",
    "title": "Karnataka Coast, Sacred Shrines & Royal Heritage",
    "region": "Karnataka",
    "destination": "gokarna",
    "place": "Gokarna & coastal Karnataka",
    "pickup": "Gokarna",
    "end": "Bengaluru",
    "prices": [
      24999,
      35999,
      52999
    ],
    "route": [
      "Gokarna",
      "Honnavar",
      "Murudeshwar",
      "Kollur",
      "Udupi",
      "Dharmasthala",
      "Kukke Subramanya",
      "Sringeri",
      "Halebidu",
      "Chikmagaluru",
      "Belur",
      "Mysuru",
      "Srirangapatna",
      "Bengaluru",
      "Nandi Hills"
    ],
    "days": [
      {
        "title": "Gokarna coast",
        "overnight": "Gokarna",
        "places": [
          {
            "destination": "Gokarna",
            "title": "Mahabaleshwar Temple",
            "description": "Temple precinct subject to rules"
          },
          {
            "destination": "Gokarna",
            "title": "Om Beach",
            "description": "Coastal scenery; safe access only",
            "image_key": "gokarna",
            "image_label": "Om Beach"
          }
        ],
        "day": 1,
        "activities": [
          "Mahabaleshwar Temple",
          "Om Beach"
        ],
        "sights": [
          {
            "destination": "Gokarna",
            "title": "Mahabaleshwar Temple",
            "description": "Temple precinct subject to rules"
          },
          {
            "destination": "Gokarna",
            "title": "Om Beach",
            "description": "Coastal scenery; safe access only",
            "image_key": "gokarna",
            "image_label": "Om Beach"
          }
        ]
      },
      {
        "title": "Honnavar and Murudeshwar",
        "overnight": "Kollur or Udupi",
        "places": [
          {
            "destination": "Honnavar",
            "title": "Mangrove Boardwalk / Eco Beach",
            "description": "Choose safe accessible viewpoint according to time"
          },
          {
            "destination": "Murudeshwar",
            "title": "Murudeshwar Shiva statue and temple",
            "description": "Temple and coastline precinct",
            "image_key": "murudeshwar",
            "image_label": "Murudeshwar Shiva statue and temple"
          },
          {
            "destination": "Kollur",
            "title": "Mookambika Temple",
            "description": "Evening if confirmed schedule permits; otherwise earliest next day"
          }
        ],
        "day": 2,
        "activities": [
          "Mangrove Boardwalk / Eco Beach",
          "Murudeshwar Shiva statue and temple",
          "Mookambika Temple"
        ],
        "sights": [
          {
            "destination": "Honnavar",
            "title": "Mangrove Boardwalk / Eco Beach",
            "description": "Choose safe accessible viewpoint according to time"
          },
          {
            "destination": "Murudeshwar",
            "title": "Murudeshwar Shiva statue and temple",
            "description": "Temple and coastline precinct",
            "image_key": "murudeshwar",
            "image_label": "Murudeshwar Shiva statue and temple"
          },
          {
            "destination": "Kollur",
            "title": "Mookambika Temple",
            "description": "Evening if confirmed schedule permits; otherwise earliest next day"
          }
        ]
      },
      {
        "title": "Udupi to Dharmasthala",
        "overnight": "Dharmasthala",
        "places": [
          {
            "destination": "Udupi",
            "title": "Sri Krishna Temple",
            "description": "Temple access and queues apply",
            "image_key": "udupi-temple",
            "image_label": "Sri Krishna Temple"
          },
          {
            "destination": "Malpe",
            "title": "Malpe Beach",
            "description": "Waterfront visit if time permits",
            "image_key": "malpe-beach",
            "image_label": "Malpe Beach"
          },
          {
            "destination": "Malpe",
            "title": "St Mary's Island",
            "description": "Ferry excursion only if daylight, season, actual tickets and transfer timing allow; not guaranteed",
            "image_key": "st-marys-island",
            "image_label": "St Mary's Island basalt shoreline"
          },
          {
            "destination": "Dharmasthala",
            "title": "Manjunatha Temple",
            "description": "Evening temple visit if road and opening conditions permit"
          }
        ],
        "day": 3,
        "activities": [
          "Sri Krishna Temple",
          "Malpe Beach",
          "St Mary's Island",
          "Manjunatha Temple"
        ],
        "sights": [
          {
            "destination": "Udupi",
            "title": "Sri Krishna Temple",
            "description": "Temple access and queues apply",
            "image_key": "udupi-temple",
            "image_label": "Sri Krishna Temple"
          },
          {
            "destination": "Malpe",
            "title": "Malpe Beach",
            "description": "Waterfront visit if time permits",
            "image_key": "malpe-beach",
            "image_label": "Malpe Beach"
          },
          {
            "destination": "Malpe",
            "title": "St Mary's Island",
            "description": "Ferry excursion only if daylight, season, actual tickets and transfer timing allow; not guaranteed",
            "image_key": "st-marys-island",
            "image_label": "St Mary's Island basalt shoreline"
          },
          {
            "destination": "Dharmasthala",
            "title": "Manjunatha Temple",
            "description": "Evening temple visit if road and opening conditions permit"
          }
        ]
      },
      {
        "title": "Kukke and Sringeri",
        "overnight": "Sringeri",
        "places": [
          {
            "destination": "Kukke Subramanya",
            "title": "Kukke Subramanya Temple",
            "description": "Morning shrine access subject to queue"
          },
          {
            "destination": "Sringeri",
            "title": "Sharadamba and Vidyashankara temples",
            "description": "Evening temple precinct where hours permit"
          }
        ],
        "day": 4,
        "activities": [
          "Kukke Subramanya Temple",
          "Sharadamba and Vidyashankara temples"
        ],
        "sights": [
          {
            "destination": "Kukke Subramanya",
            "title": "Kukke Subramanya Temple",
            "description": "Morning shrine access subject to queue"
          },
          {
            "destination": "Sringeri",
            "title": "Sharadamba and Vidyashankara temples",
            "description": "Evening temple precinct where hours permit"
          }
        ]
      },
      {
        "title": "Hoysala and coffee corridor",
        "overnight": "Mysuru or Hassan",
        "places": [
          {
            "destination": "Halebidu",
            "title": "Hoysaleswara Temple",
            "description": "Archaeological temple precinct",
            "image_key": "halebidu-hoysaleswara",
            "image_label": "Hoysaleswara Temple architecture, Halebidu"
          },
          {
            "destination": "Chikmagaluru",
            "title": "Coffee countryside",
            "description": "Short landscape visit, not a summit hike",
            "image_key": "chikmagaluru-hills",
            "image_label": "Chikmagaluru panoramic hills; area reference, not a coffee plantation"
          },
          {
            "destination": "Belur",
            "title": "Chennakeshava Temple",
            "description": "Planned stop when daylight and travel schedule permit",
            "image_key": "belur-chennakeshava",
            "image_label": "Chennakeshava Temple architecture and carvings, Belur"
          }
        ],
        "day": 5,
        "activities": [
          "Hoysaleswara Temple",
          "Coffee countryside",
          "Chennakeshava Temple"
        ],
        "sights": [
          {
            "destination": "Halebidu",
            "title": "Hoysaleswara Temple",
            "description": "Archaeological temple precinct",
            "image_key": "halebidu-hoysaleswara",
            "image_label": "Hoysaleswara Temple architecture, Halebidu"
          },
          {
            "destination": "Chikmagaluru",
            "title": "Coffee countryside",
            "description": "Short landscape visit, not a summit hike",
            "image_key": "chikmagaluru-hills",
            "image_label": "Chikmagaluru panoramic hills; area reference, not a coffee plantation"
          },
          {
            "destination": "Belur",
            "title": "Chennakeshava Temple",
            "description": "Planned stop when daylight and travel schedule permit",
            "image_key": "belur-chennakeshava",
            "image_label": "Chennakeshava Temple architecture and carvings, Belur"
          }
        ]
      },
      {
        "title": "Royal heritage and city transfer",
        "overnight": "Bengaluru",
        "places": [
          {
            "destination": "Mysuru",
            "title": "Mysuru Palace",
            "description": "Opening and ticket conditions",
            "image_key": "mysuru",
            "image_label": "Mysuru Palace"
          },
          {
            "destination": "Mysuru",
            "title": "Brindavan Gardens",
            "description": "KRS terraced gardens; no guaranteed fountain show",
            "image_key": "brindavan-gardens",
            "image_label": "Brindavan Gardens"
          },
          {
            "destination": "Srirangapatna",
            "title": "Ranganathaswamy Temple / fort precinct",
            "description": "Choose accessible visit if traffic allows"
          }
        ],
        "day": 6,
        "activities": [
          "Mysuru Palace",
          "Brindavan Gardens",
          "Ranganathaswamy Temple / fort precinct"
        ],
        "sights": [
          {
            "destination": "Mysuru",
            "title": "Mysuru Palace",
            "description": "Opening and ticket conditions",
            "image_key": "mysuru",
            "image_label": "Mysuru Palace"
          },
          {
            "destination": "Mysuru",
            "title": "Brindavan Gardens",
            "description": "KRS terraced gardens; no guaranteed fountain show",
            "image_key": "brindavan-gardens",
            "image_label": "Brindavan Gardens"
          },
          {
            "destination": "Srirangapatna",
            "title": "Ranganathaswamy Temple / fort precinct",
            "description": "Choose accessible visit if traffic allows"
          }
        ]
      },
      {
        "title": "Bengaluru and Nandi onward",
        "overnight": "None",
        "places": [
          {
            "destination": "Bengaluru",
            "title": "Cubbon Park and Vidhana Soudha exterior",
            "description": "Compact city orientation; select eligible access",
            "image_key": "vidhana-soudha",
            "image_label": "Vidhana Soudha exterior at sunset, Bengaluru"
          },
          {
            "destination": "Nandi Hills",
            "title": "Nandi Hills viewpoint",
            "description": "Daytime confirmed access only; no sunrise guarantee",
            "image_key": "nandi-hills",
            "image_label": "Woodland path at Nandi Hills; destination reference, not viewpoint or sunrise"
          }
        ],
        "day": 7,
        "activities": [
          "Cubbon Park and Vidhana Soudha exterior",
          "Nandi Hills viewpoint"
        ],
        "sights": [
          {
            "destination": "Bengaluru",
            "title": "Cubbon Park and Vidhana Soudha exterior",
            "description": "Compact city orientation; select eligible access",
            "image_key": "vidhana-soudha",
            "image_label": "Vidhana Soudha exterior at sunset, Bengaluru"
          },
          {
            "destination": "Nandi Hills",
            "title": "Nandi Hills viewpoint",
            "description": "Daytime confirmed access only; no sunrise guarantee",
            "image_key": "nandi-hills",
            "image_label": "Woodland path at Nandi Hills; destination reference, not viewpoint or sunrise"
          }
        ]
      }
    ],
    "notes": "Dense seven-day local reference skeleton, not a guaranteed operational schedule. Nine local days recommended for all full visits, ferry and safe daylight transfers. Some stops must be substituted/deferred by agreement if delays; Hyderabad travel adds days and costs. Do not force night driving or promise all interiors.",
    "image_key": "murudeshwar"
  },
  {
    "slug": "karnataka-vijayanagara-royal",
    "title": "Vijayanagara, Nandi Hills & Royal Mysuru",
    "region": "Karnataka",
    "destination": "hampi",
    "place": "Hampi & Vijayanagara",
    "pickup": "Hosapete",
    "end": "Mysuru",
    "prices": [
      18999,
      26999,
      39999
    ],
    "route": [
      "Hosapete",
      "Hampi",
      "Nandi Hills",
      "Bengaluru",
      "Mysuru"
    ],
    "days": [
      {
        "title": "Hampi sacred heritage",
        "overnight": "Hampi",
        "places": [
          {
            "destination": "Hampi",
            "title": "Virupaksha Temple",
            "description": "Temple precinct subject to opening",
            "image_key": "virupaksha-hampi",
            "image_label": "Virupaksha Temple tower, Hampi"
          },
          {
            "destination": "Hampi",
            "title": "Hampi Bazaar",
            "description": "Historic market area"
          },
          {
            "destination": "Hampi",
            "title": "Hemakuta Hill",
            "description": "Accessible monument viewpoints, heat and walking caution"
          }
        ],
        "day": 1,
        "activities": [
          "Virupaksha Temple",
          "Hampi Bazaar",
          "Hemakuta Hill"
        ],
        "sights": [
          {
            "destination": "Hampi",
            "title": "Virupaksha Temple",
            "description": "Temple precinct subject to opening",
            "image_key": "virupaksha-hampi",
            "image_label": "Virupaksha Temple tower, Hampi"
          },
          {
            "destination": "Hampi",
            "title": "Hampi Bazaar",
            "description": "Historic market area"
          },
          {
            "destination": "Hampi",
            "title": "Hemakuta Hill",
            "description": "Accessible monument viewpoints, heat and walking caution"
          }
        ]
      },
      {
        "title": "Royal enclosure",
        "overnight": "Hampi",
        "places": [
          {
            "destination": "Hampi",
            "title": "Vittala Temple and Stone Chariot",
            "description": "Archaeological precinct subject to access",
            "image_key": "hampi-chariot",
            "image_label": "Stone Chariot at Vittala Temple, Hampi"
          },
          {
            "destination": "Hampi",
            "title": "Royal Enclosure",
            "description": "Historic remains"
          },
          {
            "destination": "Hampi",
            "title": "Lotus Mahal and Elephant Stables",
            "description": "Monument complex, access and time conditions"
          }
        ],
        "day": 2,
        "activities": [
          "Vittala Temple and Stone Chariot",
          "Royal Enclosure",
          "Lotus Mahal and Elephant Stables"
        ],
        "sights": [
          {
            "destination": "Hampi",
            "title": "Vittala Temple and Stone Chariot",
            "description": "Archaeological precinct subject to access",
            "image_key": "hampi-chariot",
            "image_label": "Stone Chariot at Vittala Temple, Hampi"
          },
          {
            "destination": "Hampi",
            "title": "Royal Enclosure",
            "description": "Historic remains"
          },
          {
            "destination": "Hampi",
            "title": "Lotus Mahal and Elephant Stables",
            "description": "Monument complex, access and time conditions"
          }
        ]
      },
      {
        "title": "Long inland transfer",
        "overnight": "Nandi foothills",
        "places": [],
        "day": 3,
        "activities": [
          "Checkout and onward transfer with rest and travel buffer"
        ],
        "sights": []
      },
      {
        "title": "Nandi and Bengaluru",
        "overnight": "Bengaluru",
        "places": [
          {
            "destination": "Nandi Hills",
            "title": "Nandi Hills viewpoint",
            "description": "Safe daytime access subject to weather",
            "image_key": "nandi-hills",
            "image_label": "Woodland path at Nandi Hills; destination reference, not viewpoint or sunrise"
          },
          {
            "destination": "Nandi Hills",
            "title": "Bhoga Nandeeshwara Temple",
            "description": "Temple at foothill subject to opening"
          },
          {
            "destination": "Bengaluru",
            "title": "Cubbon Park / Vidhana Soudha exterior",
            "description": "City orientation",
            "image_key": "vidhana-soudha",
            "image_label": "Vidhana Soudha exterior at sunset, Bengaluru"
          }
        ],
        "day": 4,
        "activities": [
          "Nandi Hills viewpoint",
          "Bhoga Nandeeshwara Temple",
          "Cubbon Park / Vidhana Soudha exterior"
        ],
        "sights": [
          {
            "destination": "Nandi Hills",
            "title": "Nandi Hills viewpoint",
            "description": "Safe daytime access subject to weather",
            "image_key": "nandi-hills",
            "image_label": "Woodland path at Nandi Hills; destination reference, not viewpoint or sunrise"
          },
          {
            "destination": "Nandi Hills",
            "title": "Bhoga Nandeeshwara Temple",
            "description": "Temple at foothill subject to opening"
          },
          {
            "destination": "Bengaluru",
            "title": "Cubbon Park / Vidhana Soudha exterior",
            "description": "City orientation",
            "image_key": "vidhana-soudha",
            "image_label": "Vidhana Soudha exterior at sunset, Bengaluru"
          }
        ]
      },
      {
        "title": "Bengaluru to Mysuru",
        "overnight": "Mysuru",
        "places": [
          {
            "destination": "Bengaluru",
            "title": "Lalbagh Botanical Garden",
            "description": "Garden access, allow road transfer buffer"
          }
        ],
        "day": 5,
        "activities": [
          "Lalbagh Botanical Garden"
        ],
        "sights": [
          {
            "destination": "Bengaluru",
            "title": "Lalbagh Botanical Garden",
            "description": "Garden access, allow road transfer buffer"
          }
        ]
      },
      {
        "title": "Mysuru royal highlights",
        "overnight": "None",
        "places": [
          {
            "destination": "Mysuru",
            "title": "Mysuru Palace",
            "description": "Royal palace precinct",
            "image_key": "mysuru",
            "image_label": "Mysuru Palace"
          },
          {
            "destination": "Mysuru",
            "title": "Brindavan Gardens",
            "description": "Garden visit or Srirangapatna alternative if onward time permits",
            "image_key": "brindavan-gardens",
            "image_label": "Brindavan Gardens"
          }
        ],
        "day": 6,
        "activities": [
          "Mysuru Palace",
          "Brindavan Gardens"
        ],
        "sights": [
          {
            "destination": "Mysuru",
            "title": "Mysuru Palace",
            "description": "Royal palace precinct",
            "image_key": "mysuru",
            "image_label": "Mysuru Palace"
          },
          {
            "destination": "Mysuru",
            "title": "Brindavan Gardens",
            "description": "Garden visit or Srirangapatna alternative if onward time permits",
            "image_key": "brindavan-gardens",
            "image_label": "Brindavan Gardens"
          }
        ]
      }
    ],
    "notes": "Six local days, long Hampi–Nandi road day reserved. Hyderabad legs separate; no coracle or risky summit guarantee, no compulsory Badami detour.",
    "image_key": "hampi-chariot"
  },
  {
    "slug": "karnataka-mysuru-coffee-trails",
    "title": "Royal Mysuru, Chikmagaluru & Coorg Coffee Trails",
    "region": "Karnataka",
    "destination": "mysuru",
    "place": "Mysuru & Coorg",
    "pickup": "Mysuru",
    "end": "Mysuru",
    "prices": [
      16999,
      22999,
      33999
    ],
    "route": [
      "Mysuru",
      "Chikmagaluru",
      "Madikeri",
      "Bylakuppe",
      "Mysuru"
    ],
    "days": [
      {
        "title": "Mysuru royal heritage",
        "overnight": "Mysuru",
        "places": [
          {
            "destination": "Mysuru",
            "title": "Mysuru Palace",
            "description": "Royal palace precinct",
            "image_key": "mysuru",
            "image_label": "Mysuru Palace"
          },
          {
            "destination": "Mysuru",
            "title": "Devaraja Market",
            "description": "Market walk"
          },
          {
            "destination": "Mysuru",
            "title": "Chamundi Hills",
            "description": "Temple and views if traffic and hours allow"
          }
        ],
        "day": 1,
        "activities": [
          "Mysuru Palace",
          "Devaraja Market",
          "Chamundi Hills"
        ],
        "sights": [
          {
            "destination": "Mysuru",
            "title": "Mysuru Palace",
            "description": "Royal palace precinct",
            "image_key": "mysuru",
            "image_label": "Mysuru Palace"
          },
          {
            "destination": "Mysuru",
            "title": "Devaraja Market",
            "description": "Market walk"
          },
          {
            "destination": "Mysuru",
            "title": "Chamundi Hills",
            "description": "Temple and views if traffic and hours allow"
          }
        ]
      },
      {
        "title": "Coffee country transfer",
        "overnight": "Chikmagaluru",
        "places": [
          {
            "destination": "Belur",
            "title": "Chennakeshava Temple",
            "description": "En-route visit if travel and opening allow",
            "image_key": "belur-chennakeshava",
            "image_label": "Chennakeshava Temple architecture and carvings, Belur"
          }
        ],
        "day": 2,
        "activities": [
          "Chennakeshava Temple"
        ],
        "sights": [
          {
            "destination": "Belur",
            "title": "Chennakeshava Temple",
            "description": "En-route visit if travel and opening allow",
            "image_key": "belur-chennakeshava",
            "image_label": "Chennakeshava Temple architecture and carvings, Belur"
          }
        ]
      },
      {
        "title": "Chikmagaluru nature",
        "overnight": "Chikmagaluru",
        "places": [
          {
            "destination": "Chikmagaluru",
            "title": "Mullayanagiri viewpoint",
            "description": "Access subject to road and visibility",
            "image_key": "chikmagaluru-hills",
            "image_label": "Chikmagaluru panoramic hills; area reference, not a confirmed peak view"
          },
          {
            "destination": "Chikmagaluru",
            "title": "Chikmagaluru coffee estate",
            "description": "Host permission and terrain safety apply"
          },
          {
            "destination": "Chikmagaluru",
            "title": "Hirekolale Lake",
            "description": "Lakeside view when daylight permits"
          }
        ],
        "day": 3,
        "activities": [
          "Mullayanagiri viewpoint",
          "Chikmagaluru coffee estate",
          "Hirekolale Lake"
        ],
        "sights": [
          {
            "destination": "Chikmagaluru",
            "title": "Mullayanagiri viewpoint",
            "description": "Access subject to road and visibility",
            "image_key": "chikmagaluru-hills",
            "image_label": "Chikmagaluru panoramic hills; area reference, not a confirmed peak view"
          },
          {
            "destination": "Chikmagaluru",
            "title": "Chikmagaluru coffee estate",
            "description": "Host permission and terrain safety apply"
          },
          {
            "destination": "Chikmagaluru",
            "title": "Hirekolale Lake",
            "description": "Lakeside view when daylight permits"
          }
        ]
      },
      {
        "title": "Madikeri hills",
        "overnight": "Coorg",
        "places": [
          {
            "destination": "Madikeri",
            "title": "Raja's Seat",
            "description": "Garden viewpoint subject to weather"
          }
        ],
        "day": 4,
        "activities": [
          "Raja's Seat"
        ],
        "sights": [
          {
            "destination": "Madikeri",
            "title": "Raja's Seat",
            "description": "Garden viewpoint subject to weather"
          }
        ]
      },
      {
        "title": "Coorg nature and coffee",
        "overnight": "Coorg",
        "places": [
          {
            "destination": "Madikeri",
            "title": "Abbey Falls",
            "description": "Designated viewing areas only",
            "image_key": "abbey-falls",
            "image_label": "Abbey Falls, Coorg"
          },
          {
            "destination": "Coorg",
            "title": "Coorg coffee plantation",
            "description": "Estate landscape subject to permission",
            "image_key": "coorg",
            "image_label": "Coorg coffee plantation"
          },
          {
            "destination": "Madikeri",
            "title": "Omkareshwara Temple",
            "description": "Temple precinct if opening allows"
          }
        ],
        "day": 5,
        "activities": [
          "Abbey Falls",
          "Coorg coffee plantation",
          "Omkareshwara Temple"
        ],
        "sights": [
          {
            "destination": "Madikeri",
            "title": "Abbey Falls",
            "description": "Designated viewing areas only",
            "image_key": "abbey-falls",
            "image_label": "Abbey Falls, Coorg"
          },
          {
            "destination": "Coorg",
            "title": "Coorg coffee plantation",
            "description": "Estate landscape subject to permission",
            "image_key": "coorg",
            "image_label": "Coorg coffee plantation"
          },
          {
            "destination": "Madikeri",
            "title": "Omkareshwara Temple",
            "description": "Temple precinct if opening allows"
          }
        ]
      },
      {
        "title": "Monastery and return",
        "overnight": "None",
        "places": [
          {
            "destination": "Bylakuppe",
            "title": "Namdroling Monastery",
            "description": "Visitor rules and opening conditions"
          }
        ],
        "day": 6,
        "activities": [
          "Namdroling Monastery"
        ],
        "sights": [
          {
            "destination": "Bylakuppe",
            "title": "Namdroling Monastery",
            "description": "Visitor rules and opening conditions"
          }
        ]
      }
    ],
    "notes": "Six local days with five actual planned nights; Hyderabad transfers separate. No unsafe waterfall water entry or jeep/wildlife guarantees.",
    "image_key": "coorg"
  },
  {
    "slug": "andhra-krishna-godavari-ghats",
    "title": "Krishna to Godavari & Eastern Ghats",
    "region": "Andhra Pradesh",
    "destination": "vijayawada",
    "place": "Vijayawada & Krishna–Godavari corridor",
    "pickup": "Vijayawada",
    "end": "Visakhapatnam",
    "prices": [
      14999,
      21999,
      32999
    ],
    "route": [
      "Vijayawada",
      "Rajamahendravaram",
      "Annavaram",
      "Visakhapatnam",
      "Borra Caves",
      "Araku Valley",
      "Visakhapatnam"
    ],
    "days": [
      {
        "title": "Krishna river heritage",
        "overnight": "Vijayawada",
        "places": [
          {
            "destination": "Vijayawada",
            "title": "Kanaka Durga Temple",
            "description": "Indrakeeladri temple access and queue rules",
            "image_key": "kanaka-durga",
            "image_label": "Kanaka Durga temple gopuram at twilight"
          },
          {
            "destination": "Vijayawada",
            "title": "Prakasam Barrage",
            "description": "Krishna river viewpoint; no road obstruction",
            "image_key": "prakasam-barrage",
            "image_label": "Prakasam Barrage and Krishna River"
          },
          {
            "destination": "Undavalli",
            "title": "Undavalli Caves",
            "description": "Opening and time permitting"
          }
        ],
        "day": 1,
        "activities": [
          "Kanaka Durga Temple",
          "Prakasam Barrage",
          "Undavalli Caves"
        ],
        "sights": [
          {
            "destination": "Vijayawada",
            "title": "Kanaka Durga Temple",
            "description": "Indrakeeladri temple access and queue rules",
            "image_key": "kanaka-durga",
            "image_label": "Kanaka Durga temple gopuram at twilight"
          },
          {
            "destination": "Vijayawada",
            "title": "Prakasam Barrage",
            "description": "Krishna river viewpoint; no road obstruction",
            "image_key": "prakasam-barrage",
            "image_label": "Prakasam Barrage and Krishna River"
          },
          {
            "destination": "Undavalli",
            "title": "Undavalli Caves",
            "description": "Opening and time permitting"
          }
        ]
      },
      {
        "title": "Godavari transfer",
        "overnight": "Rajamahendravaram",
        "places": [
          {
            "destination": "Rajamahendravaram",
            "title": "Godavari bridge viewpoint and Pushkar Ghat",
            "description": "Public riverfront viewpoint"
          },
          {
            "destination": "Dowleswaram",
            "title": "Sir Arthur Cotton Museum",
            "description": "Opening and time permitting"
          }
        ],
        "day": 2,
        "activities": [
          "Godavari bridge viewpoint and Pushkar Ghat",
          "Sir Arthur Cotton Museum"
        ],
        "sights": [
          {
            "destination": "Rajamahendravaram",
            "title": "Godavari bridge viewpoint and Pushkar Ghat",
            "description": "Public riverfront viewpoint"
          },
          {
            "destination": "Dowleswaram",
            "title": "Sir Arthur Cotton Museum",
            "description": "Opening and time permitting"
          }
        ]
      },
      {
        "title": "Annavaram and coast",
        "overnight": "Visakhapatnam",
        "places": [
          {
            "destination": "Annavaram",
            "title": "Veera Venkata Satyanarayana Temple",
            "description": "Temple access subject to ritual hours and queues"
          }
        ],
        "day": 3,
        "activities": [
          "Veera Venkata Satyanarayana Temple"
        ],
        "sights": [
          {
            "destination": "Annavaram",
            "title": "Veera Venkata Satyanarayana Temple",
            "description": "Temple access subject to ritual hours and queues"
          }
        ]
      },
      {
        "title": "Visakhapatnam city",
        "overnight": "Visakhapatnam",
        "places": [
          {
            "destination": "Simhachalam",
            "title": "Simhachalam Temple",
            "description": "Temple access and queue rules"
          },
          {
            "destination": "Visakhapatnam",
            "title": "RK Beach",
            "description": "Promenade",
            "image_key": "rk-beach-day",
            "image_label": "RK Beach rocky shoreline, daytime"
          },
          {
            "destination": "Visakhapatnam",
            "title": "Kailasagiri",
            "description": "Hilltop shoreline panorama",
            "image_key": "vizag",
            "image_label": "Kailasagiri"
          },
          {
            "destination": "Visakhapatnam",
            "title": "Submarine Museum",
            "description": "Opening and time permitting"
          }
        ],
        "day": 4,
        "activities": [
          "Simhachalam Temple",
          "RK Beach",
          "Kailasagiri",
          "Submarine Museum"
        ],
        "sights": [
          {
            "destination": "Simhachalam",
            "title": "Simhachalam Temple",
            "description": "Temple access and queue rules"
          },
          {
            "destination": "Visakhapatnam",
            "title": "RK Beach",
            "description": "Promenade",
            "image_key": "rk-beach-day",
            "image_label": "RK Beach rocky shoreline, daytime"
          },
          {
            "destination": "Visakhapatnam",
            "title": "Kailasagiri",
            "description": "Hilltop shoreline panorama",
            "image_key": "vizag",
            "image_label": "Kailasagiri"
          },
          {
            "destination": "Visakhapatnam",
            "title": "Submarine Museum",
            "description": "Opening and time permitting"
          }
        ]
      },
      {
        "title": "Eastern Ghats",
        "overnight": "Araku Valley",
        "places": [
          {
            "destination": "Borra Caves",
            "title": "Borra Caves",
            "description": "Limestone caves; admissions and operating hours apply",
            "image_key": "borra-caves",
            "image_label": "Borra Caves"
          },
          {
            "destination": "Ananthagiri",
            "title": "Ananthagiri coffee area",
            "description": "Scenic estate area, permission required",
            "image_key": "ananthagiri",
            "image_label": "Ananthagiri coffee plantation"
          }
        ],
        "day": 5,
        "activities": [
          "Borra Caves",
          "Ananthagiri coffee area"
        ],
        "sights": [
          {
            "destination": "Borra Caves",
            "title": "Borra Caves",
            "description": "Limestone caves; admissions and operating hours apply",
            "image_key": "borra-caves",
            "image_label": "Borra Caves"
          },
          {
            "destination": "Ananthagiri",
            "title": "Ananthagiri coffee area",
            "description": "Scenic estate area, permission required",
            "image_key": "ananthagiri",
            "image_label": "Ananthagiri coffee plantation"
          }
        ]
      },
      {
        "title": "Valley return",
        "overnight": "None",
        "places": [
          {
            "destination": "Araku Valley",
            "title": "Araku Tribal Museum",
            "description": "Opening hours apply",
            "image_key": "araku-tribal-museum",
            "image_label": "Araku Tribal Museum entrance"
          },
          {
            "destination": "Araku Valley",
            "title": "Padmapuram Gardens",
            "description": "Access and travel time permitting",
            "image_key": "padmapuram",
            "image_label": "Garden sculpture at Padmapuram Gardens"
          },
          {
            "destination": "Galikonda",
            "title": "Galikonda viewpoint",
            "description": "Roadside stopping only where safe",
            "image_key": "galikonda",
            "image_label": "Galikonda viewpoint terrain; reference photograph"
          }
        ],
        "day": 6,
        "activities": [
          "Araku Tribal Museum",
          "Padmapuram Gardens",
          "Galikonda viewpoint"
        ],
        "sights": [
          {
            "destination": "Araku Valley",
            "title": "Araku Tribal Museum",
            "description": "Opening hours apply",
            "image_key": "araku-tribal-museum",
            "image_label": "Araku Tribal Museum entrance"
          },
          {
            "destination": "Araku Valley",
            "title": "Padmapuram Gardens",
            "description": "Access and travel time permitting",
            "image_key": "padmapuram",
            "image_label": "Garden sculpture at Padmapuram Gardens"
          },
          {
            "destination": "Galikonda",
            "title": "Galikonda viewpoint",
            "description": "Roadside stopping only where safe",
            "image_key": "galikonda",
            "image_label": "Galikonda viewpoint terrain; reference photograph"
          }
        ]
      }
    ],
    "notes": "Six local one-way days; Hyderabad access and home return separately estimated. No Papikondalu or full Bheemili extension in this corridor; separate local packages serve those routes.",
    "image_key": "prakasam-barrage"
  },
  {
    "slug": "rayalaseema-sacred-shrines",
    "title": "Rayalaseema Sacred Shrines: Narasimha, Shiva & Tirumala",
    "region": "Andhra Pradesh",
    "destination": "nandyal",
    "place": "Nandyal & Rayalaseema",
    "pickup": "Hyderabad",
    "end": "Hyderabad",
    "prices": [
      17999,
      25999,
      38999
    ],
    "route": [
      "Hyderabad",
      "Yaganti",
      "Nandyal",
      "Mahanandi",
      "Ahobilam",
      "Tirupati",
      "Tirumala",
      "Srikalahasti",
      "Kanipakam",
      "Lepakshi",
      "Anantapur",
      "Hyderabad"
    ],
    "days": [
      {
        "title": "Road to Rayalaseema",
        "overnight": "Nandyal",
        "places": [
          {
            "destination": "Yaganti",
            "title": "Uma Maheswara Temple and Nandi precinct",
            "description": "Temple access and road conditions"
          }
        ],
        "day": 1,
        "activities": [
          "Uma Maheswara Temple and Nandi precinct"
        ],
        "sights": [
          {
            "destination": "Yaganti",
            "title": "Uma Maheswara Temple and Nandi precinct",
            "description": "Temple access and road conditions"
          }
        ]
      },
      {
        "title": "Mahanandi and Lower Ahobilam",
        "overnight": "Ahobilam / Allagadda",
        "places": [
          {
            "destination": "Mahanandi",
            "title": "Mahanandi Temple",
            "description": "Temple rules and crowds",
            "image_key": "mahanandi",
            "image_label": "Mahanandi temple skyline"
          },
          {
            "destination": "Lower Ahobilam",
            "title": "Prahlada Varada Narasimha Temple",
            "description": "Core accessible shrine"
          }
        ],
        "day": 2,
        "activities": [
          "Mahanandi Temple",
          "Prahlada Varada Narasimha Temple"
        ],
        "sights": [
          {
            "destination": "Mahanandi",
            "title": "Mahanandi Temple",
            "description": "Temple rules and crowds",
            "image_key": "mahanandi",
            "image_label": "Mahanandi temple skyline"
          },
          {
            "destination": "Lower Ahobilam",
            "title": "Prahlada Varada Narasimha Temple",
            "description": "Core accessible shrine"
          }
        ]
      },
      {
        "title": "Upper Ahobilam to Tirupati",
        "overnight": "Tirupati",
        "places": [
          {
            "destination": "Upper Ahobilam",
            "title": "Ahobila Narasimha Temple",
            "description": "Steps and safe access; long onward drive requires rest and daylight",
            "image_key": "ahobilam",
            "image_label": "Ahobilam temple precinct in the hills; area photograph, not exact shrine detail"
          }
        ],
        "day": 3,
        "activities": [
          "Ahobila Narasimha Temple"
        ],
        "sights": [
          {
            "destination": "Upper Ahobilam",
            "title": "Ahobila Narasimha Temple",
            "description": "Steps and safe access; long onward drive requires rest and daylight",
            "image_key": "ahobilam",
            "image_label": "Ahobilam temple precinct in the hills; area photograph, not exact shrine detail"
          }
        ]
      },
      {
        "title": "Tirumala dedicated day",
        "overnight": "Tirupati",
        "places": [
          {
            "destination": "Tirumala",
            "title": "Sri Venkateswara Temple precinct",
            "description": "Darshan time/slot must be independently confirmed through official TTD; no guaranteed slot or included ticket"
          }
        ],
        "day": 4,
        "activities": [
          "Sri Venkateswara Temple precinct"
        ],
        "sights": [
          {
            "destination": "Tirumala",
            "title": "Sri Venkateswara Temple precinct",
            "description": "Darshan time/slot must be independently confirmed through official TTD; no guaranteed slot or included ticket"
          }
        ]
      },
      {
        "title": "Srikalahasti and Kanipakam",
        "overnight": "Chittoor",
        "places": [
          {
            "destination": "Srikalahasti",
            "title": "Srikalahasti Shiva Temple",
            "description": "General shrine visit; paid puja excluded",
            "image_key": "srikalahasti",
            "image_label": "Srikalahasti Temple entrance"
          },
          {
            "destination": "Kanipakam",
            "title": "Varasiddhi Vinayaka Temple",
            "description": "Entry and queue conditions",
            "image_key": "kanipakam",
            "image_label": "Kanipakam Temple gopuram"
          }
        ],
        "day": 5,
        "activities": [
          "Srikalahasti Shiva Temple",
          "Varasiddhi Vinayaka Temple"
        ],
        "sights": [
          {
            "destination": "Srikalahasti",
            "title": "Srikalahasti Shiva Temple",
            "description": "General shrine visit; paid puja excluded",
            "image_key": "srikalahasti",
            "image_label": "Srikalahasti Temple entrance"
          },
          {
            "destination": "Kanipakam",
            "title": "Varasiddhi Vinayaka Temple",
            "description": "Entry and queue conditions",
            "image_key": "kanipakam",
            "image_label": "Kanipakam Temple gopuram"
          }
        ]
      },
      {
        "title": "Lepakshi and return corridor",
        "overnight": "Anantapur",
        "places": [
          {
            "destination": "Lepakshi",
            "title": "Veerabhadra Temple and Nandi",
            "description": "Temple and monument precinct",
            "image_key": "lepakshi",
            "image_label": "Lepakshi Veerabhadra Temple front"
          }
        ],
        "day": 6,
        "activities": [
          "Veerabhadra Temple and Nandi"
        ],
        "sights": [
          {
            "destination": "Lepakshi",
            "title": "Veerabhadra Temple and Nandi",
            "description": "Temple and monument precinct",
            "image_key": "lepakshi",
            "image_label": "Lepakshi Veerabhadra Temple front"
          }
        ]
      },
      {
        "title": "Hyderabad return",
        "overnight": "None",
        "places": [],
        "day": 7,
        "activities": [
          "Checkout and onward transfer with rest and travel buffer"
        ],
        "sights": []
      }
    ],
    "notes": "Seven days from Hyderabad return reference. Upper Ahobilam transfer day may require extra night; eight days advised for full Nava Narasimha. TTD advance slot and venue requirements must be verified by traveller, not guaranteed; no unsafe trails or priority darshan promises.",
    "image_key": "lepakshi"
  }
]
$proposals$::jsonb) LOOP
   i:=i+1; n:=jsonb_array_length(item->'days');
   IF n NOT BETWEEN 1 AND 9 OR jsonb_array_length(item->'prices')<>3 OR jsonb_array_length(item->'route')=0 THEN RAISE EXCEPTION 'Invalid proposal %',item->>'slug';END IF;
   IF EXISTS(SELECT 1 FROM catalog_packages WHERE slug=item->>'slug') THEN RAISE EXCEPTION 'Unexpected existing slug %',item->>'slug';END IF;
   INSERT INTO catalog_destinations(slug,region,place,aliases,is_public)
    VALUES(item->>'destination',item->>'region',item->>'place',item->>'place',true) ON CONFLICT(slug) DO NOTHING;
   IF NOT EXISTS(SELECT 1 FROM catalog_destinations WHERE slug=item->>'destination' AND region=item->>'region' AND is_public) THEN RAISE EXCEPTION 'Unexpected destination %',item->>'destination';END IF;
   nights:=CASE WHEN n=1 THEN 'No overnight stay' ELSE (n-1)||' local route nights' END;
   activity:='Planned named sightseeing in route order; access, closure, weather and timing constraints apply';
   IF item->>'slug'='bhadrachalam-papikondalu' THEN activity:=activity||'; shared Papikondalu cruise ticket planning allowance in every tier, subject to licensed operation'; END IF;
   IF item->>'slug' IN('kerala-grand-journey','kerala-hills-houseboat') THEN activity:=activity||'; one licensed houseboat night planning allowance, subject to confirmation'; END IF;
   offers:='{}'::jsonb;
   FOREACH tier_name IN ARRAY ARRAY['Essential','Comfort','Luxury'] LOOP
      amount:=(item->'prices'->>(CASE tier_name WHEN 'Essential' THEN 0 WHEN 'Comfort' THEN 1 ELSE 2 END))::int;
      IF amount<=0 THEN RAISE EXCEPTION 'Invalid tier price'; END IF;
      plan_stay:=CASE WHEN n=1 THEN nights WHEN tier_name='Essential' THEN 'Standard twin/share accommodation; '||nights WHEN tier_name='Comfort' THEN 'Comfort-class twin-share accommodation; '||nights ELSE 'Premium-class twin-share accommodation where available; '||nights END;
      IF item->>'slug' IN('kerala-grand-journey','kerala-hills-houseboat') THEN plan_stay:=plan_stay||', including one planned licensed houseboat night (vessel/cabin not confirmed)'; END IF;
      ride:=CASE WHEN tier_name='Essential' THEN 'Shared AC vehicle; common meeting point / return' WHEN tier_name='Comfort' THEN 'Private AC vehicle sized to party, subject to luggage and road access' ELSE 'Premium private vehicle sized to party, subject to class availability and road access' END;
      meal:=CASE WHEN tier_name='Essential' THEN 'Daily breakfast, lunch and dinner planning allowance' ELSE 'Self-arranged at base estimate; optional daily meal allowance' END;
      pace:=CASE WHEN tier_name='Essential' THEN 'Scheduled group travel and agreed return times' WHEN tier_name='Comfort' THEN 'Fixed route with modest flexible buffers' ELSE 'Fixed route with more flexible pacing subject to driver rest, opening hours and travel limits' END;
      offer:=jsonb_build_object('price',amount,'stay',plan_stay,'transport',ride,'activities',activity,'meals',meal,'pace',pace,
       'plan_details',jsonb_build_object('stay_images',CASE WHEN n=1 THEN '[]'::jsonb ELSE jsonb_build_array('room-example-'||lower(tier_name)) END,
         'stay_facilities',CASE WHEN n=1 THEN jsonb_build_array('No overnight stay included') ELSE jsonb_build_array('Representative room class only; exact property and facilities quote pending') END,
         'dining',meal||'; actual restaurant and menu not contracted',
         'vehicle_features',jsonb_build_array(ride,'Actual vehicle, luggage capacity and driver schedule require confirmation'),
         'activity_policy',item->>'notes'));
      offers:=offers||jsonb_build_object(tier_name,offer);
   END LOOP;
   IF NOT ((offers->'Essential'->>'price')::int <= (offers->'Comfort'->>'price')::int AND (offers->'Comfort'->>'price')::int <= (offers->'Luxury'->>'price')::int) THEN RAISE EXCEPTION 'Unordered estimates';END IF;
   home_basis:=CASE WHEN item->>'pickup'='Hyderabad' AND item->>'end'='Hyderabad'
     THEN 'Hyderabad is the route reference; included base route has the published hub meeting and return. Extra home legs quote separately.'
     ELSE 'Hyderabad is the planning reference only. Listed duration and price cover local route from '||(item->>'pickup')||' to '||(item->>'end')||'; travel from Hyderabad/home and onward return may add explicitly quoted days, nights and vehicle costs.' END;
   INSERT INTO catalog_packages(slug,destination,operator_slug,title,days,price_inr,pickup,inclusions,exclusions,stay,meals,transport,guide,position_no,status,is_public,demo,route_stops,end_city,itinerary,price_basis,tiers,image_key)
   VALUES(item->>'slug',item->>'destination','demo',item->>'title',n,(item->'prices'->>0)::int,item->>'pickup',
     activity||'; tier-specific accommodation, route transport and meals as selected. '||(item->>'notes'),
     'Taxes, unlisted tickets, personal expenses, unverified extra transfers and actual venue charges excluded unless explicitly stated; no live supplier guarantee. '||home_basis,
     nights,'Tier-specific meal planning allowance','Tier-specific shared or private route vehicle','Local assistance where appropriate and verified',20+i,'published',true,true,
     ARRAY(SELECT jsonb_array_elements_text(item->'route')),item->>'end',item->'days',
     'Illustrative INR per adult; shared group / twin-share party basis, not a live quote. '||home_basis,offers,nullif(item->>'image_key',''));
 END LOOP;
 IF i<>13 THEN RAISE EXCEPTION 'Expected thirteen new plans'; END IF;
 -- Retire discovery only. Retained snapshots supply owner history through 047.
 -- Existing departure/reservation rows, payments, dates, capacities and historical snapshots untouched.
 UPDATE catalog_packages SET status='archived',is_public=false WHERE slug=ANY(retire) AND demo AND operator_slug='demo';
END
$catalog$;



-- Complete tier-specific per-day detail for the new 13 and three newly
-- versioned plans. Old booked pricing/itinerary snapshots are not rewritten.
DO $tierdays$
DECLARE p catalog_packages; name text; offers jsonb; offer jsonb; details jsonb; schedule jsonb; logistics jsonb;
BEGIN
 FOR p IN SELECT * FROM catalog_packages WHERE slug=ANY(ARRAY['old-city-2027','south-warangal-day-2027','south-vizag-araku-2027','hyderabad-food-day','bhadrachalam-papikondalu','tamil-nadu-sacred-trails','tamil-nadu-temple-coast','ooty-coonoor-nilgiris','kodaikanal-lakes-forests','kerala-grand-journey','kerala-hills-houseboat','karnataka-grand-circuit','karnataka-vijayanagara-royal','karnataka-mysuru-coffee-trails','andhra-krishna-godavari-ghats','rayalaseema-sacred-shrines'])
 LOOP
   offers:=p.tiers;
   FOREACH name IN ARRAY ARRAY['Essential','Comfort','Luxury'] LOOP
     offer:=offers->name; details:=coalesce(offer->'plan_details','{}'::jsonb);
     SELECT jsonb_agg(concat(d.item->>'title',': ',CASE name WHEN 'Essential' THEN 'Scheduled group visit slots and agreed vehicle return times' WHEN 'Comfort' THEN 'Moderate flexible buffers on the fixed route' ELSE 'Flexible pacing within the fixed route, agreed day duration and safe access' END,'; venue hours, travel windows and actual access must be confirmed') ORDER BY d.pos),
        jsonb_agg(concat(d.item->>'title',': ',CASE name WHEN 'Essential' THEN 'Fixed common meetup and shared route vehicle; planned local stops and return as agreed' WHEN 'Comfort' THEN 'Private AC car or suitable private vehicle for party; local door pickup and door return subject to confirmed details and quote for extra legs' ELSE 'Premium private vehicle appropriate to party; local door pickup and door return subject to vehicle availability and quote for extra legs' END,
          CASE WHEN d.item->>'overnight' IS NULL OR d.item->>'overnight'='None' THEN '; onward travel and safe driver-rest buffer' ELSE '; planned overnight: '||(d.item->>'overnight') END) ORDER BY d.pos)
       INTO schedule,logistics FROM jsonb_array_elements(p.itinerary) WITH ORDINALITY d(item,pos);
     IF jsonb_array_length(schedule)<>p.days OR jsonb_array_length(logistics)<>p.days THEN RAISE EXCEPTION 'Incomplete tier schedule % %',p.slug,name; END IF;
     details:=details||jsonb_build_object('day_schedule',schedule,'day_logistics',logistics);
     offer:=offer||jsonb_build_object('plan_details',details); offers:=jsonb_set(offers,ARRAY[name],offer);
   END LOOP;
   UPDATE catalog_packages SET tiers=offers WHERE slug=p.slug;
 END LOOP;
END
$tierdays$;
-- Refine the surviving valley-base nature escape, not the coast-and-valley
-- itinerary. Exact public metadata enrichment only; no daily logistics,
-- duration, price, transport, route identity or historical data modification.
DO $nature$
DECLARE old catalog_packages; patched jsonb;
BEGIN
 SELECT * INTO STRICT old FROM catalog_packages WHERE slug='hill-trails' AND demo AND operator_slug='demo' AND status='published' AND is_public FOR UPDATE;
 IF old.days<>4 OR EXISTS(SELECT 1 FROM demo_holds h JOIN demo_departures d ON d.id=h.departure_id WHERE d.slug=old.slug)
  OR EXISTS(SELECT 1 FROM demo_group_reservations g JOIN demo_departures d ON d.id=g.departure_id WHERE d.slug=old.slug)
  OR EXISTS(SELECT 1 FROM trip_plans t WHERE t.package_slug=old.slug)
  OR EXISTS(SELECT 1 FROM demo_bookings b WHERE b.slug=old.slug)
  OR EXISTS(SELECT 1 FROM customer_wishlist w WHERE w.package_slug=old.slug)
  OR EXISTS(SELECT 1 FROM private_travel_collection_items c WHERE c.kind='package' AND c.value=old.slug)
  OR EXISTS(SELECT 1 FROM demo_group_waitlists w WHERE w.slug=old.slug)
 THEN RAISE EXCEPTION 'Hill-trails reference or length changed; inspect before refining'; END IF;
 SELECT jsonb_agg(CASE (d.item->>'day')::int
  WHEN 1 THEN d.item||jsonb_build_object('places',$places$[
   {"title":"Ananthagiri coffee hills","destination":"Ananthagiri","description":"Scenic coffee hills on the transfer corridor; actual estate entry only with host permission. No compulsory estate tour.","image_key":"ananthagiri","image_label":"Ananthagiri coffee plantation"},
   {"title":"Araku Valley","destination":"Araku Valley","description":"Three nights in the valley as a slow nature base, not a Vizag city or coastal tour.","image_key":"araku-panorama","image_label":"Araku Valley panoramic landscape"}
   ]$places$::jsonb)
  WHEN 2 THEN d.item||jsonb_build_object('places',$places$[
   {"title":"Araku local guided nature trail","destination":"Araku Valley","description":"A host-selected short nature trail only if confirmed, safe and open; final trail, fitness requirements and guide depend on weather and permissions. No named remote peak or waterfall guarantee."}
   ]$places$::jsonb)
  WHEN 3 THEN d.item||jsonb_build_object('places',$places$[
   {"title":"Padmapuram Gardens","destination":"Araku Valley","description":"Local valley garden visit during a gentle leisure day, subject to opening and access.","image_key":"padmapuram","image_label":"Padmapuram Gardens sculpture"},
   {"title":"Galikonda viewpoint","destination":"Galikonda","description":"Eastern Ghats scenic viewpoint when road conditions and safe stopping allow; use a shorter local viewpoint alternative by agreement if access is unavailable.","image_key":"galikonda","image_label":"Galikonda viewpoint terrain; reference photograph"}
   ]$places$::jsonb)
  ELSE d.item END ORDER BY d.pos) INTO patched FROM jsonb_array_elements(old.itinerary) WITH ORDINALITY d(item,pos);
 UPDATE catalog_packages SET itinerary=patched WHERE slug=old.slug;
END
$nature$;

-- Update only public-facing estimate disclosures on retained original rows.
-- The route, amount, duration, tier offers and existing owner snapshots remain intact.
DO $localbasis$
DECLARE changed int;
BEGIN
 UPDATE catalog_packages
 SET price_basis=price_basis||' '||CASE WHEN pickup='Hyderabad' AND coalesce(end_city,pickup)='Hyderabad'
   THEN 'Hyderabad is the published route reference; included base route starts and ends at its Hyderabad hub. Outside-hub home pickup/return legs require a separate estimate.'
   ELSE 'Hyderabad is a planning reference only. The displayed days and price cover the local itinerary from '||pickup||' to '||coalesce(end_city,pickup)||'. Hyderabad/home outbound and onward return travel may add separately quoted days, nights, meals and per-vehicle transport cost.' END,
 exclusions=exclusions||'; extra travel to/from the included route hubs (including separately quoted Hyderabad/home outbound and return travel time, lodging, meals and vehicle costs where applicable) excluded.'
 WHERE slug=ANY(ARRAY['coffee-walk','hill-trails','old-city-2027','south-madurai-kodai','south-rameswaram-loop','south-vizag-araku-2027','south-warangal-day-2027'])
   AND demo AND operator_slug='demo' AND is_public AND status='published';
 GET DIAGNOSTICS changed=ROW_COUNT;
 IF changed<>7 THEN RAISE EXCEPTION 'Unexpected retained original count %',changed;END IF;
END
$localbasis$;