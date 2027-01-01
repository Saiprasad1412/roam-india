-- Round 3: structured attraction metadata on reviewed demo plans; material route revisions
-- create a new version, and old reference rows are never rewritten or deleted.
-- No departure creation or supplier/availability claims. Run only via migration ledger.
DO $refine$
DECLARE proposal jsonb; source catalog_packages; revised jsonb; revised_days integer; old_day jsonb; proposed_day jsonb;
 target_slug text; entry jsonb; tier_name text; offers jsonb; tier_offer jsonb; new_price integer; day_idx integer;
 new_stay text; route text[];
BEGIN
 FOR proposal IN SELECT value FROM jsonb_array_elements($data$
[
  {
    "slug": "lake-cruise",
    "title": null,
    "prices": null,
    "days": [
      {
        "day": 1,
        "title": "Backwater departure",
        "overnight": "Houseboat",
        "places": [
          {
            "title": "Vembanad Lake",
            "description": "Lake landscape and planned houseboat passage",
            "destination": "Alappuzha / Vembanad Lake"
          },
          {
            "title": "Kuttanad backwaters",
            "description": "Canal and paddy-field views where route allows",
            "destination": "Kuttanad"
          }
        ]
      },
      {
        "day": 2,
        "title": "Morning backwaters",
        "overnight": "None",
        "places": [
          {
            "title": "Alappuzha waterfront",
            "description": "Disembark and enjoy the waterfront if onward timing allows",
            "destination": "Alappuzha"
          }
        ]
      }
    ]
  },
  {
    "slug": "canal-stay",
    "title": null,
    "prices": null,
    "days": [
      {
        "day": 1,
        "title": "Kochi to Alappuzha",
        "overnight": "Alappuzha",
        "places": [
          {
            "title": "Alappuzha village",
            "description": "Village walk and waterside scenery",
            "destination": "Alappuzha"
          }
        ]
      },
      {
        "day": 2,
        "title": "Village canals",
        "overnight": "Alappuzha",
        "places": [
          {
            "title": "Kuttanad village canals",
            "description": "Weather-dependent guided canoe and waterside village scenery",
            "destination": "Kuttanad"
          },
          {
            "title": "Kuttanad paddy fields",
            "description": "View the lowland agricultural landscape",
            "destination": "Kuttanad"
          }
        ]
      },
      {
        "day": 3,
        "title": "Return to Kochi",
        "overnight": "None",
        "places": []
      }
    ]
  },
  {
    "slug": "coffee-walk",
    "title": null,
    "prices": null,
    "days": [
      {
        "day": 1,
        "title": "Vizag to Araku",
        "overnight": "Araku Valley",
        "places": [
          {
            "title": "Araku Valley viewpoints",
            "description": "Valley scenery and orientation",
            "destination": "Araku Valley",
            "image_key": "araku-panorama",
            "image_label": "Araku Valley panoramic landscape"
          }
        ]
      },
      {
        "day": 2,
        "title": "Coffee country",
        "overnight": "Araku Valley",
        "places": [
          {
            "title": "Araku coffee estates",
            "description": "Coffee estate walk subject to host access",
            "destination": "Araku Valley",
            "image_key": "araku-coffee",
            "image_label": "Araku coffee plantation"
          },
          {
            "title": "Araku Tribal Museum",
            "description": "Museum visit subject to hours and ticket availability",
            "destination": "Araku Valley"
          },
          {
            "title": "Araku local market",
            "description": "Explore the town market",
            "destination": "Araku Valley"
          }
        ]
      },
      {
        "day": 3,
        "title": "Return to Visakhapatnam",
        "overnight": "None",
        "places": []
      }
    ]
  },
  {
    "slug": "hill-trails",
    "title": null,
    "prices": null,
    "days": [
      {
        "day": 1,
        "title": "Hill transfer",
        "overnight": "Araku Valley",
        "places": [
          {
            "title": "Araku Valley",
            "description": "Hill scenery and lodge orientation",
            "destination": "Araku Valley",
            "image_key": "araku-panorama",
            "image_label": "Araku Valley panoramic landscape"
          }
        ]
      },
      {
        "day": 2,
        "title": "Guided hill trail",
        "overnight": "Araku Valley",
        "places": [
          {
            "title": "Araku local hill trail",
            "description": "Short guided walk only when weather, access and operator permit",
            "destination": "Araku Valley"
          }
        ]
      },
      {
        "day": 3,
        "title": "Valley discovery",
        "overnight": "Araku Valley",
        "places": [
          {
            "title": "Araku Valley viewpoints",
            "description": "Scenic local viewpoints and guided short walk",
            "destination": "Araku Valley",
            "image_key": "araku-panorama",
            "image_label": "Araku Valley panoramic landscape"
          }
        ]
      },
      {
        "day": 4,
        "title": "Return to Vizag",
        "overnight": "None",
        "places": []
      }
    ]
  },
  {
    "slug": "old-city",
    "title": "Hyderabad Heritage & City Highlights",
    "prices": [
      4499,
      6499,
      9499
    ],
    "days": [
      {
        "day": 1,
        "title": "Old City heritage",
        "overnight": "Hyderabad",
        "places": [
          {
            "title": "Charminar",
            "description": "Historic monument precinct; entry subject to hours",
            "destination": "Hyderabad Old City",
            "image_key": "hyderabad",
            "image_label": "Charminar, Hyderabad"
          },
          {
            "title": "Laad Bazaar",
            "description": "Traditional bangles and market lanes",
            "destination": "Hyderabad Old City",
            "image_key": "charminar-laad",
            "image_label": "Charminar from Laad Bazaar, Hyderabad"
          },
          {
            "title": "Mecca Masjid",
            "description": "Mosque precinct; respectful exterior visit and access rules",
            "destination": "Hyderabad Old City"
          },
          {
            "title": "Chowmahalla Palace",
            "description": "Historic palace complex subject to opening hours",
            "destination": "Hyderabad Old City",
            "image_key": "chowmahalla",
            "image_label": "Chowmahalla Palace, Hyderabad"
          },
          {
            "title": "Salar Jung Museum",
            "description": "Museum collection; weekly closure and entry times apply",
            "destination": "Hyderabad Old City"
          }
        ]
      },
      {
        "day": 2,
        "title": "City landmarks",
        "overnight": "None",
        "places": [
          {
            "title": "Golconda Fort",
            "description": "Fort complex with substantial walking; access hours apply",
            "destination": "Hyderabad"
          },
          {
            "title": "Birla Mandir",
            "description": "Temple visit subject to access and dress rules",
            "destination": "Hyderabad"
          },
          {
            "title": "Hussain Sagar / Tank Bund",
            "description": "Lakefront evening stroll with onward buffer",
            "destination": "Hyderabad"
          }
        ]
      }
    ],
    "route": [
      "Hyderabad"
    ]
  },
  {
    "slug": "food-trail",
    "title": null,
    "prices": null,
    "days": [
      {
        "day": 1,
        "title": "Old Hyderabad",
        "overnight": "Hyderabad",
        "places": [
          {
            "title": "Charminar",
            "description": "Old City precinct and nearby food lanes",
            "destination": "Hyderabad Old City",
            "image_key": "hyderabad",
            "image_label": "Charminar, Hyderabad"
          },
          {
            "title": "Laad Bazaar",
            "description": "Historic market walk",
            "destination": "Hyderabad Old City",
            "image_key": "charminar-laad",
            "image_label": "Charminar from Laad Bazaar, Hyderabad"
          }
        ]
      },
      {
        "day": 2,
        "title": "Food and city culture",
        "overnight": "Hyderabad",
        "places": [
          {
            "title": "Chowmahalla Palace precinct",
            "description": "City heritage alongside neighborhood food tastings",
            "destination": "Hyderabad Old City",
            "image_key": "chowmahalla",
            "image_label": "Chowmahalla Palace, Hyderabad"
          },
          {
            "title": "Hyderabad food markets",
            "description": "Taste local dishes subject to food safety, dietary preferences and verified vendor availability",
            "destination": "Hyderabad"
          }
        ]
      },
      {
        "day": 3,
        "title": "Return and departure",
        "overnight": "None",
        "places": [
          {
            "title": "Hyderabad local shops",
            "description": "Optional final shopping before onward travel",
            "destination": "Hyderabad"
          }
        ]
      }
    ]
  },
  {
    "slug": "south-coastal-karnataka",
    "title": null,
    "prices": null,
    "days": [
      {
        "day": 1,
        "title": "Gokarna coast",
        "overnight": "Gokarna",
        "places": [
          {
            "title": "Mahabaleshwar Temple",
            "description": "Temple precinct subject to opening and access",
            "destination": "Gokarna"
          },
          {
            "title": "Om Beach",
            "description": "Coastal viewpoint and beach walk; sea conditions apply",
            "image_key": "gokarna",
            "image_label": "Om Beach",
            "destination": "Gokarna"
          }
        ]
      },
      {
        "day": 2,
        "title": "Murudeshwar coast",
        "overnight": "Murudeshwar",
        "places": [
          {
            "title": "Murudeshwar Shiva statue and temple",
            "description": "Temple and coastline precinct",
            "image_key": "murudeshwar",
            "image_label": "Murudeshwar Shiva statue and temple",
            "destination": "Murudeshwar"
          }
        ]
      },
      {
        "day": 3,
        "title": "Udupi coastal heritage",
        "overnight": "Udupi",
        "places": [
          {
            "title": "Udupi Sri Krishna Temple",
            "description": "Temple precinct subject to entry rules",
            "image_key": "udupi-temple",
            "image_label": "Udupi Sri Krishna Temple",
            "destination": "Udupi"
          },
          {
            "title": "Malpe Beach",
            "description": "Coastal waterfront; weather and water safety apply",
            "image_key": "malpe-beach",
            "image_label": "Malpe Beach",
            "destination": "Malpe"
          }
        ]
      },
      {
        "day": 4,
        "title": "Return to Mangaluru",
        "overnight": "None",
        "places": []
      }
    ]
  },
  {
    "slug": "south-mysuru-coorg",
    "title": null,
    "prices": null,
    "days": [
      {
        "day": 1,
        "title": "Mysuru heritage",
        "overnight": "Mysuru",
        "places": [
          {
            "title": "Mysuru Palace",
            "description": "Royal palace precinct; ticket and opening hours apply",
            "image_key": "mysuru",
            "image_label": "Mysuru Palace",
            "destination": "Mysuru"
          }
        ]
      },
      {
        "day": 2,
        "title": "Madikeri transfer",
        "overnight": "Madikeri",
        "places": [
          {
            "title": "Raja's Seat",
            "description": "Madikeri garden viewpoint subject to weather",
            "destination": "Madikeri"
          }
        ]
      },
      {
        "day": 3,
        "title": "Coffee country",
        "overnight": "Madikeri",
        "places": [
          {
            "title": "Coorg coffee estate",
            "description": "Coffee landscape; estate entry subject to host permission",
            "image_key": "coorg",
            "image_label": "Coorg coffee estate",
            "destination": "Coorg"
          },
          {
            "title": "Abbey Falls",
            "description": "Designated waterfall viewing area only",
            "destination": "Madikeri"
          }
        ]
      },
      {
        "day": 4,
        "title": "Bengaluru return",
        "overnight": "None",
        "places": [
          {
            "title": "Bylakuppe Namdroling Monastery",
            "description": "Monastery precinct subject to visiting hours",
            "destination": "Bylakuppe"
          }
        ]
      }
    ]
  },
  {
    "slug": "south-warangal-day",
    "title": "Yadadri & Kakatiya Heritage Circuit",
    "prices": [
      4499,
      6499,
      8999
    ],
    "days": [
      {
        "day": 1,
        "title": "Early start: five sacred and heritage stops",
        "overnight": "None",
        "places": [
          {
            "title": "Yadadri Sri Lakshmi Narasimha Temple",
            "description": "Morning temple visit with hill queues and entry conditions",
            "destination": "Yadagirigutta"
          },
          {
            "title": "Swarnagiri Sree Venkateswara Temple",
            "description": "Bhuvanagiri temple precinct; confirm morning darshan window",
            "destination": "Bhuvanagiri",
            "image_key": "swarnagiri",
            "image_label": "Swarnagiri Temple exterior"
          },
          {
            "title": "Warangal Fort",
            "description": "Kakatiya monument ruins and gateway; daylight access",
            "image_key": "warangal",
            "image_label": "Warangal Fort",
            "destination": "Warangal"
          },
          {
            "title": "Thousand Pillar Temple",
            "description": "Hanamkonda architectural landmark; access rules apply",
            "destination": "Hanamkonda",
            "image_key": "thousand-pillar",
            "image_label": "Thousand Pillar Temple, Hanamkonda"
          },
          {
            "title": "Bhadrakali Temple",
            "description": "Temple and lake precinct before return; queue and closing time apply",
            "destination": "Warangal",
            "image_key": "bhadrakali",
            "image_label": "Bhadrakali Temple entrance"
          }
        ]
      }
    ],
    "route": [
      "Hyderabad",
      "Yadagirigutta",
      "Bhuvanagiri",
      "Warangal",
      "Hanamkonda",
      "Hyderabad"
    ]
  },
  {
    "slug": "south-vizag-araku",
    "title": "Vizag Coast & Araku Scenic Escape",
    "prices": [
      8999,
      12999,
      17999
    ],
    "days": [
      {
        "day": 1,
        "title": "Vizag city coast",
        "overnight": "Visakhapatnam",
        "places": [
          {
            "title": "RK Beach",
            "description": "Promenade and sea views",
            "destination": "Visakhapatnam"
          },
          {
            "title": "Kailasagiri",
            "description": "Hilltop city and shoreline view",
            "image_key": "vizag",
            "image_label": "Kailasagiri",
            "destination": "Visakhapatnam"
          }
        ]
      },
      {
        "day": 2,
        "title": "Northern coast",
        "overnight": "Visakhapatnam",
        "places": [
          {
            "title": "Rushikonda Beach",
            "description": "Coastal scenery; water conditions apply",
            "destination": "Rushikonda",
            "image_key": "rushikonda-aerial",
            "image_label": "Rushikonda shoreline from above"
          },
          {
            "title": "Bheemili",
            "description": "Historic coastal town and waterfront",
            "destination": "Bheemili",
            "image_key": "bheemili",
            "image_label": "Bheemili rocky beach"
          }
        ]
      },
      {
        "day": 3,
        "title": "Into Araku",
        "overnight": "Araku Valley",
        "places": [
          {
            "title": "Borra Caves",
            "description": "Limestone caves; opening hours and tickets apply",
            "image_key": "borra-caves",
            "image_label": "Borra Caves",
            "destination": "Borra Caves"
          },
          {
            "title": "Ananthagiri coffee area",
            "description": "Coffee and hill scenery; estate access subject to permission",
            "destination": "Ananthagiri"
          }
        ]
      },
      {
        "day": 4,
        "title": "Araku to Vizag",
        "overnight": "None",
        "places": [
          {
            "title": "Padmapuram Gardens",
            "description": "Valley gardens subject to access and opening hours",
            "destination": "Araku Valley"
          },
          {
            "title": "Araku Tribal Museum",
            "description": "Museum subject to opening and travel time",
            "destination": "Araku Valley"
          },
          {
            "title": "Galikonda viewpoint",
            "description": "Hill views only when roadside stop is safe",
            "destination": "Galikonda"
          }
        ]
      }
    ],
    "route": [
      "Visakhapatnam",
      "Rushikonda",
      "Bheemili",
      "Visakhapatnam",
      "Borra Caves",
      "Araku Valley",
      "Visakhapatnam"
    ]
  },
  {
    "slug": "south-kerala-circuit",
    "title": null,
    "prices": null,
    "days": [
      {
        "day": 1,
        "title": "Kochi to Munnar",
        "overnight": "Munnar",
        "places": [
          {
            "title": "Cheeyappara viewpoint",
            "description": "Roadside waterfall views only when safe",
            "destination": "Cheeyappara"
          },
          {
            "title": "Munnar tea landscape",
            "description": "Tea hills and viewpoints",
            "image_key": "munnar",
            "image_label": "Munnar tea landscape",
            "destination": "Munnar"
          }
        ]
      },
      {
        "day": 2,
        "title": "Munnar hills",
        "overnight": "Munnar",
        "places": [
          {
            "title": "Munnar Tea Museum",
            "description": "Tea history; opening hours apply",
            "destination": "Munnar"
          },
          {
            "title": "Mattupetty Dam",
            "description": "Reservoir view and hill scenery",
            "image_key": "mattupetty-dam",
            "image_label": "Mattupetty Dam",
            "destination": "Mattupetty"
          }
        ]
      },
      {
        "day": 3,
        "title": "Thekkady",
        "overnight": "Thekkady",
        "places": [
          {
            "title": "Kumily spice region",
            "description": "Spice market and landscape",
            "destination": "Kumily"
          },
          {
            "title": "Periyar lake",
            "description": "Lakeside scenery; boat or wildlife access not guaranteed",
            "image_key": "thekkady",
            "image_label": "Periyar lake",
            "destination": "Thekkady"
          }
        ]
      },
      {
        "day": 4,
        "title": "Alappuzha",
        "overnight": "Alappuzha",
        "places": [
          {
            "title": "Alappuzha backwaters",
            "description": "Backwater waterfront; boat only if separately confirmed",
            "destination": "Alappuzha"
          }
        ]
      },
      {
        "day": 5,
        "title": "Kochi return",
        "overnight": "None",
        "places": [
          {
            "title": "Fort Kochi",
            "description": "Short heritage walk only if onward arrangements permit",
            "destination": "Kochi"
          }
        ]
      }
    ]
  },
  {
    "slug": "south-madurai-kodai",
    "title": null,
    "prices": null,
    "days": [
      {
        "day": 1,
        "title": "Madurai heritage",
        "overnight": "Madurai",
        "places": [
          {
            "title": "Meenakshi Amman Temple",
            "description": "Temple precinct: access and ritual rules",
            "image_key": "madurai",
            "image_label": "Meenakshi Amman Temple",
            "destination": "Madurai"
          },
          {
            "title": "Thirumalai Nayak Palace",
            "description": "Historic palace visit subject to opening",
            "destination": "Madurai"
          }
        ]
      },
      {
        "day": 2,
        "title": "Kodaikanal hills",
        "overnight": "Kodaikanal",
        "places": [
          {
            "title": "Coaker's Walk",
            "description": "Hillside promenade when accessible",
            "destination": "Kodaikanal"
          },
          {
            "title": "Kodaikanal Lake",
            "description": "Lake promenade and scenery",
            "image_key": "kodaikanal-lake",
            "image_label": "Kodaikanal Lake",
            "destination": "Kodaikanal"
          }
        ]
      },
      {
        "day": 3,
        "title": "Kodai viewpoints",
        "overnight": "Kodaikanal",
        "places": [
          {
            "title": "Pillar Rocks",
            "description": "Viewpoint subject to visibility and safety",
            "destination": "Kodaikanal"
          },
          {
            "title": "Bryant Park",
            "description": "Garden visit subject to opening",
            "destination": "Kodaikanal"
          }
        ]
      },
      {
        "day": 4,
        "title": "Madurai return",
        "overnight": "None",
        "places": []
      }
    ]
  },
  {
    "slug": "south-rameswaram-loop",
    "title": null,
    "prices": null,
    "days": [
      {
        "day": 1,
        "title": "Madurai to Rameswaram",
        "overnight": "Rameswaram",
        "places": [
          {
            "title": "Pamban road bridge",
            "description": "Scenic road passage; no stopping on bridge",
            "destination": "Pamban"
          },
          {
            "title": "Ramanathaswamy Temple",
            "description": "Temple precinct and entry rules",
            "image_key": "ramanathaswamy",
            "image_label": "Ramanathaswamy Temple",
            "destination": "Rameswaram"
          },
          {
            "title": "Agni Theertham",
            "description": "Coastal sacred precinct; tide and safety restrictions",
            "destination": "Rameswaram"
          }
        ]
      },
      {
        "day": 2,
        "title": "Rameswaram coastline",
        "overnight": "Rameswaram",
        "places": [
          {
            "title": "Abdul Kalam Memorial",
            "description": "Memorial visit subject to opening",
            "destination": "Rameswaram"
          },
          {
            "title": "Dhanushkodi viewpoint",
            "description": "Coastal site when road access and weather allow",
            "image_key": "rameswaram",
            "image_label": "Dhanushkodi viewpoint",
            "destination": "Dhanushkodi"
          }
        ]
      },
      {
        "day": 3,
        "title": "Madurai return",
        "overnight": "None",
        "places": []
      }
    ]
  }
]
$data$::jsonb) LOOP
   SELECT * INTO STRICT source FROM catalog_packages WHERE slug=proposal->>'slug' AND operator_slug='demo' AND demo AND status='published' AND is_public FOR UPDATE;
   revised_days:=jsonb_array_length(proposal->'days');
   -- For nonmaterial data enrichment retain original schedule, activities, route,
   -- tiers, prices, title and every historical foreign key; only structured places added.
   IF proposal->>'title' IS NULL THEN
     IF revised_days<>source.days THEN RAISE EXCEPTION 'Day count changed on metadata-only plan %',source.slug; END IF;
     SELECT jsonb_agg(old.item || jsonb_build_object('places',new.item->'places') ORDER BY old.pos)
       INTO revised FROM jsonb_array_elements(source.itinerary) WITH ORDINALITY old(item,pos)
       JOIN jsonb_array_elements(proposal->'days') WITH ORDINALITY new(item,pos) ON old.pos=new.pos;
     IF jsonb_array_length(revised)<>source.days THEN RAISE EXCEPTION 'Incomplete original itinerary %',source.slug; END IF;
     UPDATE catalog_packages SET itinerary=revised WHERE slug=source.slug;
   ELSE
     -- Material changes have new catalogue identity, even if no current references.
     -- Archive only if every existing departure hold and reservation and draft is absent.
     target_slug:=source.slug||'-2027';
     IF EXISTS(SELECT 1 FROM demo_holds h JOIN demo_departures d ON h.departure_id=d.id WHERE d.slug=source.slug)
       OR EXISTS(SELECT 1 FROM demo_group_reservations g JOIN demo_departures d ON g.departure_id=d.id WHERE d.slug=source.slug)
       OR EXISTS(SELECT 1 FROM trip_plans t WHERE t.package_slug=source.slug)
       OR EXISTS(SELECT 1 FROM demo_group_waitlists w WHERE w.slug=source.slug)
       OR EXISTS(SELECT 1 FROM demo_bookings b WHERE b.slug=source.slug)
       OR EXISTS(SELECT 1 FROM customer_wishlist w WHERE w.package_slug=source.slug)
       OR EXISTS(SELECT 1 FROM private_travel_collection_items c WHERE c.kind='package' AND c.value=source.slug)
       THEN RAISE EXCEPTION 'Referenced material revision requires owner-safe retirement: %',source.slug;
     END IF;
     route:=ARRAY(SELECT jsonb_array_elements_text(proposal->'route'));
     SELECT jsonb_agg(d.item || jsonb_build_object('sights',d.item->'places','activities',
       CASE WHEN jsonb_array_length(d.item->'places')=0 THEN jsonb_build_array('Check out and continue onward with travel buffer')
       ELSE (SELECT jsonb_agg(p->>'title' ORDER BY ppos) FROM jsonb_array_elements(d.item->'places') WITH ORDINALITY z(p,ppos)) END) ORDER BY d.pos)
       INTO revised FROM jsonb_array_elements(proposal->'days') WITH ORDINALITY d(item,pos);
     offers:='{}'::jsonb;
     FOREACH tier_name IN ARRAY ARRAY['Essential','Comfort','Luxury'] LOOP
       new_price:=(proposal->'prices'->>(CASE tier_name WHEN 'Essential' THEN 0 WHEN 'Comfort' THEN 1 ELSE 2 END))::int;
       tier_offer:=source.tiers->tier_name;
       IF tier_offer IS NULL THEN RAISE EXCEPTION 'Missing tier % for %',tier_name,source.slug; END IF;
       new_stay:=CASE WHEN revised_days=1 THEN 'No overnight stay' WHEN tier_name='Essential' THEN 'Standard shared/twin stay, '|| (revised_days-1)||' nights' WHEN tier_name='Comfort' THEN 'Comfort twin-share hotel, '||(revised_days-1)||' nights' ELSE 'Premium twin-share room, '||(revised_days-1)||' nights' END;
       tier_offer:=tier_offer||jsonb_build_object('price',new_price,'stay',new_stay,'activities','Planned listed attractions, subject to access and operating conditions; unlisted tickets excluded');
       IF jsonb_typeof(tier_offer->'plan_details')='object' THEN
         tier_offer:=tier_offer||jsonb_build_object('plan_details',(tier_offer->'plan_details')-'day_schedule'-'day_logistics'-'day_meals');
       END IF;
       offers:=offers||jsonb_build_object(tier_name,tier_offer);
     END LOOP;
     INSERT INTO catalog_packages(slug,destination,operator_slug,title,days,price_inr,pickup,inclusions,exclusions,stay,meals,transport,guide,position_no,status,is_public,demo,route_stops,end_city,itinerary,price_basis,tiers,image_key)
       VALUES(target_slug,source.destination,source.operator_slug,proposal->>'title',revised_days,(proposal->'prices'->>0)::int,source.pickup,
         'Planned route, listed sightseeing and tier-specific stay, transport and meals; no confirmed supplier bookings',
         'Taxes, unlisted tickets and activities, personal expenses and unquoted transfer extras',
         CASE WHEN revised_days=1 THEN 'No overnight stay' ELSE 'Standard twin-share accommodation, '||(revised_days-1)||' nights' END,
         source.meals,source.transport,source.guide,source.position_no,'published',true,true,route,route[cardinality(route)],revised,
         'Illustrative INR per adult; shared group / twin-share basis, taxes and optional tickets excluded; no live quote',offers,source.image_key);
     -- Old ID and all associated rows remain physically intact; no false new inventory.
     UPDATE catalog_packages SET status='archived',is_public=false WHERE slug=source.slug;
   END IF;
 END LOOP;
END
$refine$;
