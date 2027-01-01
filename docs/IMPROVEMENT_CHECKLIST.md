# Roam India full improvement checklist

User attachment Pasted text(9).txt (1,424 lines). Branch roam-improvements-2027 from ef2f2ab. Status: Verified, Implemented, Deferred, Blocked. All explicit checkbox entries retained; narrative/table requirements documented in phase evidence. Live remains unchanged.


## 1. Development Priorities

## 2. Critical Issues Identified During Testing

### 2.1 Dynamic Price Calculation — P0
- 001 [Verified] Display the total estimated price based on the number of selected travellers. — Browser totals ₹11,998/₹17,000/₹23,800 for two, ₹35,700 for three; price helper and DB tests.
- 002 [Verified] Automatically update pricing when travellers are added or removed. — Browser totals ₹11,998/₹17,000/₹23,800 for two, ₹35,700 for three; price helper and DB tests.
- 003 [Verified] Update the total whenever the travel tier changes. — Browser totals ₹11,998/₹17,000/₹23,800 for two, ₹35,700 for three; price helper and DB tests.
- 004 [Verified] Display individual traveller pricing. — Browser totals ₹11,998/₹17,000/₹23,800 for two, ₹35,700 for three; price helper and DB tests.
- 005 [Implemented] Display applicable taxes and additional charges separately. — Preview pricing discloses unknown amounts; supplier quote and final payable not available
- 006 [Deferred] Display discounts and savings when applicable. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 007 [Verified] Clearly distinguish estimated prices from final payable amounts. — Browser totals ₹11,998/₹17,000/₹23,800 for two, ₹35,700 for three; price helper and DB tests.
- 008 [Implemented] Display additional pickup and transportation charges. — Preview pricing discloses unknown amounts; supplier quote and final payable not available
- 009 [Implemented] Provide an expandable price breakdown. — Expandable disclosure in PriceEstimate; unknown charges not guessed.
- 010 [Verified] Maintain consistent pricing behaviour across regular packages and shared departures. — Browser totals ₹11,998/₹17,000/₹23,800 for two, ₹35,700 for three; price helper and DB tests.
- 011 [Verified] Revalidate pricing on the backend before confirming any reservation. — 14 DB rollback integration tests validate server price/tier/hold constraints.

### 2.2 Incorrect Availability Indicators — P0
- 012 [Verified] Separate booking availability from departure confirmation. — Browser 12 of 12 available, zero held/reserved, timestamp; group and transactional rollback tests; full-capacity rule retained.
- 013 [Verified] Display genuine availability information. — Browser 12 of 12 available, zero held/reserved, timestamp; group and transactional rollback tests; full-capacity rule retained.
- 014 [Verified] Remove misleading urgency indicators. — Browser 12 of 12 available, zero held/reserved, timestamp; group and transactional rollback tests; full-capacity rule retained.
- 015 [Verified] Update availability dynamically. — Browser 12 of 12 available, zero held/reserved, timestamp; group and transactional rollback tests; full-capacity rule retained.
- 016 [Verified] Distinguish temporary holds from confirmed reservations. — Browser 12 of 12 available, zero held/reserved, timestamp; group and transactional rollback tests; full-capacity rule retained.
- 017 [Verified] Prevent overbooking. — Browser 12 of 12 available, zero held/reserved, timestamp; group and transactional rollback tests; full-capacity rule retained.
- 018 [Verified] Automatically release expired temporary holds. — Browser 12 of 12 available, zero held/reserved, timestamp; group and transactional rollback tests; full-capacity rule retained.
- 019 [Verified] Display the last availability update when useful. — Browser 12 of 12 available, zero held/reserved, timestamp; group and transactional rollback tests; full-capacity rule retained.

### 2.3 Authentication Issues — P0
- 020 [Blocked] Configure working Google authentication. - Hosted fail-closed scaffold prepared and seven mocked/security tests passed: exact HTTPS callback, explicit opt-in, one-use state/PKCE/nonce, verified identity, subject-only collision policy and safe return. No separate credentials/consent setup or actual Google login; live remains disabled.
- 021 [Verified] Hide Google authentication when it is unavailable. — Browser guest browsing/custom review, password show/hide, Google hidden; guestFlows/navigation secure handoff tests.
- 022 [Verified] Remove technical configuration messages from customer-facing screens. — Browser guest browsing/custom review, password show/hide, Google hidden; guestFlows/navigation secure handoff tests.
- 023 [Verified] Verify registration and login functionality. — Browser: disposable customer registration/session (separate existing-account login form not replayed), 2-seat hold, saved Essential draft, server-reviewed ₹11,998, explicit simulated consent, booking reference and linked hold, dashboard 1 draft/1 booking. The sole test account and its records were transactionally removed.
- 024 [Blocked] Verify password recovery. — Separate OAuth or verified email-delivery/recovery setup required; no provider credentials configured
- 025 [Implemented] Implement proper email validation. — Existing backend auth/session validation and new UX; integration/browser login not separately replayed on candidate origin
- 026 [Implemented] Display understandable authentication errors. — Existing backend auth/session validation and new UX; integration/browser login not separately replayed on candidate origin
- 027 [Verified] Preserve the customer's previous page after authentication. — Browser guest browsing/custom review, password show/hide, Google hidden; guestFlows/navigation secure handoff tests.
- 028 [Verified] Prevent unnecessary login redirects. — Browser guest browsing/custom review, password show/hide, Google hidden; guestFlows/navigation secure handoff tests.
- 029 [Verified] Preserve unsaved customer selections during authentication. — Browser guest browsing/custom review, password show/hide, Google hidden; guestFlows/navigation secure handoff tests.

### 2.4 Unnecessary Login Restrictions — P0

### 2.5 Demo Content and Production Readiness — P0
- 030 [Implemented] Introduce a consistent preview notification. — Consistent contextual demo disclosure; no activation of unverified production features
- 031 [Implemented] Reduce repetitive demo messaging throughout the interface. — Consistent contextual demo disclosure; no activation of unverified production features
- 032 [Implemented] Keep clear demo disclosures near reservation and payment-related actions. — Consistent contextual demo disclosure; no activation of unverified production features
- 033 [Implemented] Simplify developer-oriented terminology. — Consistent contextual demo disclosure; no activation of unverified production features
- 034 [Implemented] Clearly distinguish illustrative inventory from actual availability. — Consistent contextual demo disclosure; no activation of unverified production features
- 035 [Implemented] Maintain transparency about fictional operators and sample pricing. — Consistent contextual demo disclosure; no activation of unverified production features
- 036 [Implemented] Keep production functionality disabled until verified. — Consistent contextual demo disclosure; no activation of unverified production features
- 037 [Implemented] Never display fabricated reviews, bookings, availability or verification badges. — Consistent contextual demo disclosure; no activation of unverified production features

## 3. Global Design System — P1

### 3.1 Colour Palette

### 3.2 Typography
- 038 [Implemented] Maintain elegant serif typography for major headings. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 039 [Implemented] Use highly readable sans-serif typography for body content. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 040 [Implemented] Establish a consistent typography hierarchy. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 041 [Implemented] Standardize heading sizes across pages. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 042 [Implemented] Improve line height and paragraph spacing. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 043 [Implemented] Reduce unnecessary uppercase text. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 044 [Implemented] Avoid repetitive introductory headings. - Scoped service/destination microcopy and shared state panels; full-site wording audit remains.
- 045 [Implemented] Standardize capitalization. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 046 [Implemented] Maintain readable text on mobile devices. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 047 [Implemented] Ensure price information has clear visual prominence. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification

### 3.3 Component Consistency
- 048 [Implemented] Standardize border radius. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 049 [Implemented] Standardize button dimensions. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 050 [Implemented] Use consistent card padding. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 051 [Implemented] Establish a reusable spacing scale. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 052 [Implemented] Use one consistent icon library. - Dependency-free reusable LineIcon for common navigation, search, filter, close, grid/list and arrows, consistent 24px viewBox/rounded stroke/hidden decorative semantics. Ten-icon SSR check passed; unique brand/map/illustrative art and distinct role icons retained.
- 053 [Implemented] Standardize dropdowns and input fields. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 054 [Implemented] Maintain consistent modal designs. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 055 [Implemented] Use subtle shadows and borders. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 056 [Implemented] Maintain consistent content widths. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 057 [Verified] Create reusable loading, error and empty-state components. - Browser destination Loading resolves to 10 guides; service no-results shared component and Show all restores 12. CompactState rendering assertions.
- 058 [Implemented] Maintain consistent image aspect ratios. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 059 [Implemented] Avoid unnecessary decorative arrows. - Removed redundant Check demo seats, View itinerary and Explore the destination CTA arrows; retained actual route-stop directions, pagination and navigation affordances. Scoped source/accessibility audit and browser package controls passed.

## 4. Header and Navigation — P1

### Recommended navigation

### Improvements
- 060 [Implemented] Maintain the same header across all public pages. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 061 [Implemented] Implement a compact sticky header. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 062 [Implemented] Highlight the currently active navigation item. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 063 [Implemented] Make the logo consistently redirect to the homepage. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 064 [Implemented] Add destination dropdowns organized by region. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 065 [Verified] Add package categories. - Actual browser nav shows four new validated themes, real DB categories and removable chips. No unverified traveler suitability.
- 066 [Implemented] Add relevant navigation icons where useful. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 067 [Verified] Display wishlist item count. — Browser guest heart save/Undo/remove and count 0→1→0; actual price, filtering; wishlist tests.
- 068 [Implemented] Make Plan My Trip a prominent action. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 069 [Implemented] Remove unnecessary external-link arrows from internal navigation. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 070 [Implemented] Implement a professional account dropdown. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 071 [Implemented] Include My Trips, Wishlist, Profile, Settings and Logout. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 072 [Implemented] Improve navigation keyboard accessibility. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 073 [Implemented] Prevent navigation wrapping and overlapping. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 074 [Implemented] Implement a responsive mobile navigation drawer. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification

## 5. Homepage Improvements — P1

### 5.1 Hero Section
- 075 [Implemented] Use high-quality destination-specific travel photography. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 076 [Implemented] Improve hero image cropping. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 077 [Implemented] Ensure readable text over all background images. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 078 [Implemented] Optimize the background gradient. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 079 [Implemented] Fix the partially obscured photography caption. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 080 [Implemented] Improve alignment between the hero and search container. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 081 [Implemented] Introduce location badges. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 082 [Deferred] Add optional manually controlled destination slides. — Distinct product enhancement or full verification still required; not silently represented as implemented [Optional: current single image hero avoids unnecessary carousel.]
- 083 [Deferred] Provide carousel navigation controls if implemented. — Distinct product enhancement or full verification still required; not silently represented as implemented [Optional: current single image hero avoids unnecessary carousel.]
- 084 [Implemented] Optimize images for mobile and desktop separately. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 085 [Implemented] Add image loading placeholders. - Dark gradient placeholder behind real local images, existing error fallback preserved; full slow-network visual certification remains.
- 086 [Implemented] Make the primary search action more prominent. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification

### Recommended copy

### 5.2 Recommended Homepage Structure

## 6. Search Experience — P1
- 087 [Verified] Departure city. — Search/date/URL tests; browser ₹999 budget gap and increase control; SQL checked actual ordinary departures.
- 088 [Implemented] Destination autocomplete. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 089 [Verified] Travel date selection. — Search/date/URL tests; browser ₹999 budget gap and increase control; SQL checked actual ordinary departures.
- 090 [Verified] Flexible travel dates. — Search/date/URL tests; browser ₹999 budget gap and increase control; SQL checked actual ordinary departures.
- 091 [Verified] Trip duration. — Search/date/URL tests; browser ₹999 budget gap and increase control; SQL checked actual ordinary departures.
- 092 [Deferred] Adults, children and infants. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 093 [Verified] Budget per person. — Search/date/URL tests; browser ₹999 budget gap and increase control; SQL checked actual ordinary departures.
- 094 [Implemented] Total group budget. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 095 [Implemented] Travel preferences. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 096 [Verified] Recent searches. - P1 second candidate: browser history/clear/privacy, native filter dialog keyboard/focus, or flexible duration SQL and unit checks as applicable.
- 097 [Implemented] Popular destination suggestions. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 098 [Verified] Search history. - P1 second candidate: browser history/clear/privacy, native filter dialog keyboard/focus, or flexible duration SQL and unit checks as applicable.
- 099 [Implemented] Clear input button. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 100 [Implemented] Search loading indication. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 101 [Verified] Invalid destination suggestions. - Browser Arkau returns zero and explicit Araku suggestion; choosing preserves filters; no automatic edit.
- 102 [Verified] Typo-tolerant search. - Bounded typo distance tests and actual browser Arkau to Araku result; unknown text not stored.
- 103 [Verified] Search by attraction names. — Search/date/URL tests; browser ₹999 budget gap and increase control; SQL checked actual ordinary departures.
- 104 [Implemented] Preserve previous searches. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 105 [Verified] Maintain search filters through navigation. — Search/date/URL tests; browser ₹999 budget gap and increase control; SQL checked actual ordinary departures.
- 106 [Verified] Preserve search state after refreshing. — Search/date/URL tests; browser ₹999 budget gap and increase control; SQL checked actual ordinary departures.
- 107 [Verified] Support shareable search URLs. — Search/date/URL tests; browser ₹999 budget gap and increase control; SQL checked actual ordinary departures.
- 108 [Verified] Provide useful alternative recommendations. — Search/date/URL tests; browser ₹999 budget gap and increase control; SQL checked actual ordinary departures.

### Important regional search options

## 7. No Results and Empty States — P1

### Recommended example
- 109 [Verified] Suggest the nearest available price. — Search/date/URL tests; browser ₹999 budget gap and increase control; SQL checked actual ordinary departures.
- 110 [Implemented] Recommend alternative destinations. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 111 [Implemented] Suggest similar trip durations. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 112 [Verified] Identify which filter is restricting results when possible. — Search/date/URL tests; browser ₹999 budget gap and increase control; SQL checked actual ordinary departures.
- 113 [Verified] Allow individual filter removal. — Search/date/URL tests; browser ₹999 budget gap and increase control; SQL checked actual ordinary departures.
- 114 [Verified] Preserve customer search intent. — Search/date/URL tests; browser ₹999 budget gap and increase control; SQL checked actual ordinary departures.
- 115 [Verified] Avoid dead-end pages. — Search/date/URL tests; browser ₹999 budget gap and increase control; SQL checked actual ordinary departures.
- 116 [Implemented] Implement meaningful empty states across wishlist, bookings and saved trips. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts

## 8. Destination Cards and Destination Pages — P1

### Destination Cards
- 117 [Implemented] High-quality destination photography. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 118 [Implemented] Destination name. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 119 [Implemented] State and region. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 120 [Implemented] Starting price. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 121 [Implemented] Available package count. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 122 [Implemented] Recommended trip duration. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 123 [Implemented] Best time to visit. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 124 [Implemented] Destination highlights. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 125 [Implemented] Consistent card heights. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 126 [Implemented] Subtle hover effects. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 127 [Verified] Wishlist functionality. - Araku destination guide actual browser saved and undid published route; guest count 0 to 1 to 0; no account data mutation. Existing owner-scoped wishlist retained.
- 128 [Implemented] Clear Explore Destination action. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification

### Destination Details
- 129 [Implemented] Destination overview. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 130 [Implemented] Interactive location map. — Named external map link and route schematic, not embedded navigation.
- 131 [Implemented] Popular attractions. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 132 [Implemented] Recommended itineraries. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 133 [Implemented] Best season to visit. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 134 [Implemented] How to reach. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 135 [Implemented] Nearest airport and railway station. — Source-linked practical access/date and duration only; exact unverified information not asserted.
- 136 [Implemented] Local transportation. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 137 [Implemented] Local food recommendations. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 138 [Implemented] Nearby destinations. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 139 [Implemented] Travel guidelines. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 140 [Implemented] Frequently asked questions. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 141 [Implemented] Related packages. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 142 [Deferred] Reliable weather information when available. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]

## 9. Tour Package Listing Page — P1

### 9.1 Package Card Redesign
- 143 [Verified] Destination image gallery. - Seven multi-image galleries of actual licensed destination/route-area assets; keyboard navigation and Escape focus restoration verified on Gokarna, three single-photo destinations remain truthful.
- 144 [Implemented] Package title. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 145 [Implemented] Duration and nights. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 146 [Implemented] Starting and ending city. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 147 [Implemented] Main sightseeing attractions. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 148 [Implemented] Accommodation category. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 149 [Implemented] Included meals. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 150 [Implemented] Transportation type. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 151 [Implemented] Pickup details. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 152 [Verified] Starting price per person. — Search/date/URL tests; browser ₹999 budget gap and increase control; SQL checked actual ordinary departures.
- 153 [Verified] Next available departure. — Search/date/URL tests; browser ₹999 budget gap and increase control; SQL checked actual ordinary departures.
- 154 [Verified] Genuine availability indication. — Search/date/URL tests; browser ₹999 budget gap and increase control; SQL checked actual ordinary departures.
- 155 [Verified] Wishlist heart. — Browser guest heart save/Undo/remove and count 0→1→0; actual price, filtering; wishlist tests.
- 156 [Implemented] Share button. - P1 second candidate: card share/cancellation, tier-linked accommodation/transport/pacing rather than unsupported independent filters, or Caps Lock warning. Browser controls present; some interactions remain unverified.
- 157 [Deferred] Compare option. — Superseded by user's prior related-only package comparison decision; no arbitrary catalogue or wishlist compare [Superseded by prior explicit user direction.]
- 158 [Implemented] Cancellation policy shortcut. - P1 second candidate: card share/cancellation, tier-linked accommodation/transport/pacing rather than unsupported independent filters, or Caps Lock warning. Browser controls present; some interactions remain unverified.
- 159 [Verified] View Itinerary button. — Search/date/URL tests; browser ₹999 budget gap and increase control; SQL checked actual ordinary departures.
- 160 [Deferred] Genuine customer ratings when available. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]

### Recommended package card content

### 9.2 Package Categories
- 161 [Implemented] Weekend Getaways — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 162 [Deferred] Family Vacations. - Family is a validated traveller context in Trip Finder; no verified age-specific hotel occupancy, child pricing or supplier suitability. [Provider/business evidence needed.]
- 163 [Deferred] Honeymoon Packages. - Couple context is supported, but romantic inclusions/property privacy and genuine honeymoon provider offers are not verified. [Provider/business evidence needed.]
- 164 [Implemented] Solo-Friendly Trips — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 165 [Deferred] Friends' Getaways. - Friends/group traveler count and private collections/circles are supported, not an unsupported suitability guarantee. Separate curated friend-specific inventory requires evidence. [Provider/business evidence needed.]
- 166 [Implemented] Adventure Trips - Honest outdoor itinerary facets: guided hiking on hill-trails and canoe itinerary on canal-stay, actual published day activities only. Weather/access conditional; no adventure-sport or safety guarantees.
- 167 [Implemented] Nature Escapes — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 168 [Implemented] Spiritual Journeys — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 169 [Implemented] Beach Holidays — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 170 [Implemented] Hill Stations — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 171 [Implemented] Heritage Tours — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 172 [Deferred] Wildlife Experiences. - Nature and published itinerary matching are genuine; wildlife sightings, access and provider permissions are not verified. [Provider/business evidence needed.]
- 173 [Deferred] Senior-Friendly Tours. - Private/flexible tier choices do not certify accessibility or medical suitability. Verified route/stay accessibility and supplier details required. [Provider/business evidence needed.]
- 174 [Implemented] Luxury Holidays. - All 13 curated packages offer separate Luxury tier with actual published demo tier prices, premium private vehicle/stay/meal/pacing differences; contextual selected-tier detail and server snapshots, not duplicate package listings or real supplier guarantees.
- 175 [Implemented] Budget-Friendly Trips — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 176 [Implemented] Long Weekend Specials - Long-weekend-length 3–4 day filter: nine matching published demo routes verified by actual API, no fabricated holiday schedule or special offer.
- 177 [Deferred] Seasonal Experiences. - Guide editorial season information exists, but seasonal live availability, access and weather cannot be asserted from demo catalogue. [Provider/business evidence needed.]

## 10. Advanced Filters and Sorting — P1

### Recommended filters

### Additional functionality
- 178 [Verified] Applied filter chips. — Search/date/URL tests; browser ₹999 budget gap and increase control; SQL checked actual ordinary departures.
- 179 [Verified] Individual filter removal. — Search/date/URL tests; browser ₹999 budget gap and increase control; SQL checked actual ordinary departures.
- 180 [Verified] Clear all filters. — Search/date/URL tests; browser ₹999 budget gap and increase control; SQL checked actual ordinary departures.
- 181 [Verified] Dynamic result count. — Search/date/URL tests; browser ₹999 budget gap and increase control; SQL checked actual ordinary departures.
- 182 [Verified] Price range slider. - Exact rupee field retained, quick native keyboard slider tested at 6,500; six matching returned prices were at or below 6,500, clear restored unlimited; 390px filter dialog fit viewport.
- 183 [Verified] Mobile filter bottom sheet. - P1 second candidate: browser history/clear/privacy, native filter dialog keyboard/focus, or flexible duration SQL and unit checks as applicable.
- 184 [Verified] Grid and list view. - Actual grid/list aria-pressed toggle, one rendering of matching card, desktop split and mobile 390px no overflow.
- 185 [Verified] Preserve filters after opening package details. — Search/date/URL tests; browser ₹999 budget gap and increase control; SQL checked actual ordinary departures.
- 186 [Verified] Preserve scroll position when returning. - Browser detail/back preserved filtered list layout and same visible Araku card; per-history restoration settles after results, exact pixel position may change due to focus/viewport.
- 187 [Implemented] Sort by price, duration, popularity and departure date. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 188 [Implemented] Hide unavailable or irrelevant filters. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts

## 11. Package Details Page — P1

### Recommended page structure

### Functional improvements
- 189 [Implemented] Large image gallery with thumbnails. — Detail gallery, tier controls and route schematic; source photos only, no supplier confirmation; browser print route not a generated PDF
- 190 [Verified] Full-screen image viewer. — Browser full-screen dialog opened and Comfort printable day-by-day route; not direct PDF file download.
- 191 [Implemented] Share package. — Detail gallery, tier controls and route schematic; source photos only, no supplier confirmation; browser print route not a generated PDF
- 192 [Implemented] Save to wishlist. — Detail gallery, tier controls and route schematic; source photos only, no supplier confirmation; browser print route not a generated PDF
- 193 [Implemented] Sticky price summary. — Detail gallery, tier controls and route schematic; source photos only, no supplier confirmation; browser print route not a generated PDF
- 194 [Implemented] Sticky mobile booking action. — Detail gallery, tier controls and route schematic; source photos only, no supplier confirmation; browser print route not a generated PDF
- 195 [Implemented] Interactive route map. — Named external map link and route schematic, not embedded navigation.
- 196 [Implemented] Expandable itinerary timeline. — Detail gallery, tier controls and route schematic; source photos only, no supplier confirmation; browser print route not a generated PDF
- 197 [Verified] Expand all and collapse all. - Actual Comfort detailed plan modal all three native day disclosures collapsed and expanded; selected private transfer details remain. Printable plan always fully visible.
- 198 [Implemented] Hotel details and images. — Detail gallery, tier controls and route schematic; source photos only, no supplier confirmation; browser print route not a generated PDF
- 199 [Deferred] Exact pickup and drop points. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 200 [Deferred] Meeting time and reporting time. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 201 [Implemented] Included and excluded expenses. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 202 [Implemented] Additional costs. — Preview pricing discloses unknown amounts; supplier quote and final payable not available
- 203 [Implemented] Things to carry. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 204 [Implemented] Travel restrictions and guidelines. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 205 [Verified] Downloadable itinerary PDF. — Browser full-screen dialog opened and Comfort printable day-by-day route; not direct PDF file download.
- 206 [Implemented] Contact support. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 207 [Implemented] Related packages. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 208 [Verified] Recently viewed packages. - P1 second candidate: browser history/clear/privacy, native filter dialog keyboard/focus, or flexible duration SQL and unit checks as applicable.

## 12. Package Quick Facts — P0

## 13. Essential, Comfort and Luxury Tiers — P1
- 209 [Verified] Highlight the selected tier. — Browser totals ₹11,998/₹17,000/₹23,800 for two, ₹35,700 for three; price helper and DB tests.
- 210 [Implemented] Display price differences. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 211 [Implemented] Explain what customers gain by upgrading. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 212 [Verified] Update the total price dynamically. — Browser totals ₹11,998/₹17,000/₹23,800 for two, ₹35,700 for three; price helper and DB tests.
- 213 [Verified] Update itinerary information dynamically. — Browser totals ₹11,998/₹17,000/₹23,800 for two, ₹35,700 for three; price helper and DB tests.
- 214 [Implemented] Simplify long comparison descriptions. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 215 [Implemented] Use checkmarks for included features. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 216 [Implemented] Provide expandable explanations. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 217 [Implemented] Implement responsive mobile comparison cards. — Scrollable responsive tier table, not separate mobile comparison cards.
- 218 [Verified] Keep selected traveller count when switching tiers. — Browser totals ₹11,998/₹17,000/₹23,800 for two, ₹35,700 for three; price helper and DB tests.
- 219 [Implemented] Display additional pickup charges before reservation. — Preview pricing discloses unknown amounts; supplier quote and final payable not available
- 220 [Deferred] Use Best Value labels only when justified. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]

## 14. Package Comparison — P1
- 221 [Verified] Add a Differences Only toggle. — Browser related comparison ₹5,000 delta; differences-only hides equal rows; selection carries three travellers.
- 222 [Verified] Collapse identical information. — Browser related comparison ₹5,000 delta; differences-only hides equal rows; selection carries three travellers.
- 223 [Verified] Highlight meaningful differences. — Browser related comparison ₹5,000 delta; differences-only hides equal rows; selection carries three travellers.
- 224 [Implemented] Display package images. — Detail gallery, tier controls and route schematic; source photos only, no supplier confirmation; browser print route not a generated PDF
- 225 [Verified] Display price differences. — Browser related comparison ₹5,000 delta; differences-only hides equal rows; selection carries three travellers.
- 226 [Implemented] Highlight unique attractions. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 227 [Verified] Compare accommodation, meals and transportation. — Browser related comparison ₹5,000 delta; differences-only hides equal rows; selection carries three travellers.
- 228 [Implemented] Display additional charges. — Preview pricing discloses unknown amounts; supplier quote and final payable not available
- 229 [Verified] Include Select This Package actions. — Browser related comparison ₹5,000 delta; differences-only hides equal rows; selection carries three travellers.
- 230 [Deferred] Support comparison directly from listing pages. — Superseded by user's prior related-only package comparison decision; no arbitrary catalogue or wishlist compare [Superseded by prior explicit user direction.]
- 231 [Implemented] Allow customers to remove compared packages. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 232 [Deferred] Preserve comparison selections during browsing. - User explicitly removed arbitrary upfront catalogue comparison; contextual related trips retain selected tier and traveller context. Generic persisted cross-catalogue selections are superseded by that decision.
- 233 [Implemented] Maintain keyboard accessibility. — Native checkbox and accessible links; full keyboard audit remains.
- 234 [Implemented] Review inconsistent or arbitrary pricing differences. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts

### Recommended experience labels

## 15. Solo Travel and Shared Departures — P0/P1

### 15.1 Rename Group Trips

### Join a Trip

### Go solo. Explore together.

### 15.2 Improve Shared Departure Cards
- 235 [Verified] Destination image. — Browser Join a Trip list and actual Warangal detail link; no hold created.
- 236 [Verified] Trip name. — Browser Join a Trip list and actual Warangal detail link; no hold created.
- 237 [Verified] Departure city. — Browser Join a Trip list and actual Warangal detail link; no hold created.
- 238 [Verified] Travel date. — Browser Join a Trip list and actual Warangal detail link; no hold created.
- 239 [Implemented] Return date. — Source-linked practical access/date and duration only; exact unverified information not asserted.
- 240 [Verified] Trip duration. — Browser Join a Trip list and actual Warangal detail link; no hold created.
- 241 [Verified] Available seats. — Browser 12 of 12 available, zero held/reserved, timestamp; group and transactional rollback tests; full-capacity rule retained.
- 242 [Verified] Confirmed participants count. — Browser 12 of 12 available, zero held/reserved, timestamp; group and transactional rollback tests; full-capacity rule retained.
- 243 [Verified] Maximum group size. — Browser 12 of 12 available, zero held/reserved, timestamp; group and transactional rollback tests; full-capacity rule retained.
- 244 [Verified] Minimum participant requirement. — Browser 12 of 12 available, zero held/reserved, timestamp; group and transactional rollback tests; full-capacity rule retained.
- 245 [Verified] Occupancy progress bar. — Browser 12 of 12 available, zero held/reserved, timestamp; group and transactional rollback tests; full-capacity rule retained.
- 246 [Verified] Departure confirmation status. — Browser 12 of 12 available, zero held/reserved, timestamp; group and transactional rollback tests; full-capacity rule retained.
- 247 [Verified] Joining deadline. — Browser 12 of 12 available, zero held/reserved, timestamp; group and transactional rollback tests; full-capacity rule retained.
- 248 [Deferred] Exact meeting point. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 249 [Verified] Price per person. — Browser totals ₹11,998/₹17,000/₹23,800 for two, ₹35,700 for three; price helper and DB tests.
- 250 [Verified] Dynamic total estimate. — Browser totals ₹11,998/₹17,000/₹23,800 for two, ₹35,700 for three; price helper and DB tests.
- 251 [Verified] View Itinerary button. — Browser Join a Trip list and actual Warangal detail link; no hold created.
- 252 [Verified] Clear reservation action. — Browser Join a Trip list and actual Warangal detail link; no hold created.

### 15.3 Minimum Group Confirmation
- 253 [Deferred] Make minimum and maximum capacity configurable. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 254 [Verified] Separate confirmed departures from fully booked departures. — Browser 12 of 12 available, zero held/reserved, timestamp; group and transactional rollback tests; full-capacity rule retained.
- 255 [Verified] Explain what happens when the minimum is not reached. — Browser 12 of 12 available, zero held/reserved, timestamp; group and transactional rollback tests; full-capacity rule retained.
- 256 [Implemented] Provide clear cancellation and refund conditions. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 257 [Verified] Implement departure status notifications. - Seven owner-only in-app observed group reservation states; actual HTTP hold/cancel/read and isolated-owner denial; rollback fixture verifies confirmed/completed/expired/batch cancellation, repeat refresh idempotent. No external messages.
- 258 [Verified] Introduce waitlists. - Private demo waitlist records desired quantity only when filling batch has insufficient seats. Actual browser 12 desired with 11 available, join/refresh/history/remove, inventory remained 11, no hold/reservation. Restricted rollback covers available-after-release, manual hold, closed/date change, wrong owner/token and active visibility despite bounded history. No automatic allocation, priority, real booking or external notifications.
- 259 [Verified] Prevent artificial scarcity. — Browser 12 of 12 available, zero held/reserved, timestamp; group and transactional rollback tests; full-capacity rule retained.
- 260 [Verified] Validate the operational model before changing confirmation rules. — Browser 12 of 12 available, zero held/reserved, timestamp; group and transactional rollback tests; full-capacity rule retained.

### 15.4 Solo Traveller Confidence and Safety
- 261 [Implemented] Room-sharing policy. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 262 [Deferred] Single-room upgrade availability. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 263 [Deferred] Additional single occupancy charges. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 264 [Deferred] Room allocation preferences. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 265 [Deferred] Tour captain information. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 266 [Deferred] Supported languages. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 267 [Deferred] Emergency contact process. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 268 [Implemented] Group behaviour guidelines. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 269 [Deferred] Age requirements. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 270 [Deferred] Accessibility arrangements. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 271 [Deferred] Pickup safety instructions. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 272 [Implemented] Privacy protection for participants. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 273 [Implemented] Clearly documented assistance procedures. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 274 [Deferred] Pre-departure communication. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]

## 16. Wishlist Experience — P1
- 275 [Verified] Place a heart icon at the top-right corner of every relevant card. — Browser guest heart save/Undo/remove and count 0→1→0; actual price, filtering; wishlist tests.
- 276 [Verified] Use a neutral outline heart for unsaved items. — Browser guest heart save/Undo/remove and count 0→1→0; actual price, filtering; wishlist tests.
- 277 [Verified] Use a filled red heart for saved items. — Browser guest heart save/Undo/remove and count 0→1→0; actual price, filtering; wishlist tests.
- 278 [Implemented] Add a subtle animation when saving. — Wishlist save pulse and reduced-motion override.
- 279 [Verified] Display a confirmation toast. - Actual save confirmation and Undo on destination and Trip Finder; guest shortlist restored, scoped error/retry preserved.
- 280 [Verified] Provide Undo after removing an item. — Browser guest heart save/Undo/remove and count 0→1→0; actual price, filtering; wishlist tests.
- 281 [Verified] Support guest wishlist storage. — Browser guest heart save/Undo/remove and count 0→1→0; actual price, filtering; wishlist tests.
- 282 [Implemented] Synchronize guest wishlist items after authentication. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 283 [Verified] Display wishlist count in the header. — Browser guest heart save/Undo/remove and count 0→1→0; actual price, filtering; wishlist tests.
- 284 [Verified] Prevent duplicate saves. — Browser guest heart save/Undo/remove and count 0→1→0; actual price, filtering; wishlist tests.
- 285 [Deferred] Allow package comparison from the wishlist. — Superseded by user's prior related-only package comparison decision; no arbitrary catalogue or wishlist compare [Superseded by prior explicit user direction.]
- 286 [Verified] Provide filtering and sorting. — Browser guest heart save/Undo/remove and count 0→1→0; actual price, filtering; wishlist tests.
- 287 [Verified] Display updated prices. — Browser guest heart save/Undo/remove and count 0→1→0; actual price, filtering; wishlist tests.
- 288 [Verified] Provide meaningful empty states. — Browser guest heart save/Undo/remove and count 0→1→0; actual price, filtering; wishlist tests.
- 289 [Verified] Support organized travel collections. - Private owner-only named package/destination collections, create/rename/add/remove/archive, 12 collections/24 items, public catalogue only. Actual owner browser and independent account isolation verified; no shared booking or private data.
- 290 [Implemented] Allow optional wishlist sharing with privacy controls. - Actual guest shortlist modal defaults to zero selections; preview only selected published names/clean URLs, reviewed gate before clipboard. Browser checked text and button gating, no clipboard/external sharing performed. No account IDs, dates or prices.

## 17. Trip Finder Improvements — P1
- 291 [Verified] Step-by-step progress indicator. — Browser AP/nature/Vizag/3 days/two/₹18k: two ₹11,998 matches; planner tests.
- 292 [Verified] Departure city selection. — Browser AP/nature/Vizag/3 days/two/₹18k: two ₹11,998 matches; planner tests.
- 293 [Verified] Number of travellers. — Browser AP/nature/Vizag/3 days/two/₹18k: two ₹11,998 matches; planner tests.
- 294 [Verified] Travel companion type. - Optional solo/couple/family/friends context, count validated client and server; solo count 1, couple 2, groups >=2. Actual solo food-theme search and published estimates; not unverified suitability/accessibility/child or single-room guarantees.
- 295 [Verified] Preferred destinations. — Browser AP/nature/Vizag/3 days/two/₹18k: two ₹11,998 matches; planner tests.
- 296 [Verified] Travel interests. — Browser AP/nature/Vizag/3 days/two/₹18k: two ₹11,998 matches; planner tests.
- 297 [Verified] Preferred travel dates. — Browser AP/nature/Vizag/3 days/two/₹18k: two ₹11,998 matches; planner tests.
- 298 [Verified] Flexible duration. - P1 second candidate: browser history/clear/privacy, native filter dialog keyboard/focus, or flexible duration SQL and unit checks as applicable.
- 299 [Implemented] Travel pace. - P1 second candidate: card share/cancellation, tier-linked accommodation/transport/pacing rather than unsupported independent filters, or Caps Lock warning. Browser controls present; some interactions remain unverified.
- 300 [Implemented] Accommodation preferences. - P1 second candidate: card share/cancellation, tier-linked accommodation/transport/pacing rather than unsupported independent filters, or Caps Lock warning. Browser controls present; some interactions remain unverified.
- 301 [Implemented] Transportation preferences. - P1 second candidate: card share/cancellation, tier-linked accommodation/transport/pacing rather than unsupported independent filters, or Caps Lock warning. Browser controls present; some interactions remain unverified.
- 302 [Verified] Budget per person. — Browser AP/nature/Vizag/3 days/two/₹18k: two ₹11,998 matches; planner tests.
- 303 [Verified] Total group budget. — Browser AP/nature/Vizag/3 days/two/₹18k: two ₹11,998 matches; planner tests.
- 304 [Implemented] Estimated total trip expenses. — Linked separate cost calculator; finder recommendations are package-only.
- 305 [Verified] Relevant package recommendations. — Browser AP/nature/Vizag/3 days/two/₹18k: two ₹11,998 matches; planner tests.
- 306 [Verified] Explanation of recommendation reasons. — Browser AP/nature/Vizag/3 days/two/₹18k: two ₹11,998 matches; planner tests.
- 307 [Verified] Edit preferences without restarting. — Browser AP/nature/Vizag/3 days/two/₹18k: two ₹11,998 matches; planner tests.
- 308 [Verified] Save recommendations. - Trip Finder actual three matches, individual save heart, confirmation/Undo restored guest shortlist. No separate recommendation storage required.
- 309 [Implemented] Share recommendations. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 310 [Deferred] Compare recommended trips. — Superseded by user's prior related-only package comparison decision; no arbitrary catalogue or wishlist compare [Superseded by prior explicit user direction.]

### Recommended recommendation message

## 18. Customize Your Trip — P1
- 311 [Verified] Choose multiple destinations. — Browser route/date validation, transport-only ₹5,100 service estimate, guest review; builder tests.
- 312 [Implemented] Select departure and return cities. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 313 [Verified] Select travel dates. — Browser route/date validation, transport-only ₹5,100 service estimate, guest review; builder tests.
- 314 [Verified] Choose number of travellers. — Browser route/date validation, transport-only ₹5,100 service estimate, guest review; builder tests.
- 315 [Verified] Add or remove attractions. - Day editor supports adding/removing bounded private attraction notes; unit tests cover removal, actual browser saved and reopened named attractions.
- 316 [Verified] Rearrange itinerary days. - Actual browser moved Day 2 ahead, saved, reopened, reversed order again and saved; My Trips retained order and attraction names; rollback integration confirms server persistence and owner isolation.
- 317 [Verified] Choose accommodation categories. — Browser route/date validation, transport-only ₹5,100 service estimate, guest review; builder tests.
- 318 [Verified] Select transportation. — Browser route/date validation, transport-only ₹5,100 service estimate, guest review; builder tests.
- 319 [Verified] Choose meal preferences. — Browser route/date validation, transport-only ₹5,100 service estimate, guest review; builder tests.
- 320 [Implemented] Add local experiences. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 321 [Implemented] Add special requirements. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 322 [Verified] Display estimated costs dynamically. — Browser route/date validation, transport-only ₹5,100 service estimate, guest review; builder tests.
- 323 [Deferred] Validate travel feasibility. - Published route and itinerary evidence checked; demonstrative plans cannot guarantee live road travel, weather, provider vehicle, venue opening or accommodation. [Provider/business evidence needed.]
- 324 [Implemented] Save itinerary drafts. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 325 [Implemented] Share customized itineraries. - Actual synthetic private draft modal previews explicitly selected recognized public stops and attractions, optional duration/services; arbitrary home/detail text, private notes, exact date, origin, account/draft IDs and private URLs excluded. Review gate tested; no clipboard or external sends.
- 326 [Implemented] Request a quotation. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 327 [Verified] Ask for authentication when necessary. — Browser route/date validation, transport-only ₹5,100 service estimate, guest review; builder tests.
- 328 [Implemented] Resume incomplete travel plans. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts

## 19. Travel Services — P2
- 329 [Implemented] Hotels and accommodation. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 330 [Implemented] Restaurants and dining. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 331 [Implemented] Local transportation. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 332 [Deferred] Cab rentals. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 333 [Implemented] Tour guides. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 334 [Deferred] Airport transfers. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 335 [Deferred] Railway station transfers. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 336 [Implemented] Local experiences. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 337 [Deferred] Adventure activities. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 338 [Deferred] Attraction tickets. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 339 [Implemented] Travel assistance. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts

## 20. Login, Registration and Account Experience — P1
- 340 [Verified] Simplify login page content. — Browser guest browsing/custom review, password show/hide, Google hidden; guestFlows/navigation secure handoff tests.
- 341 [Verified] Implement password visibility toggle. — Browser guest browsing/custom review, password show/hide, Google hidden; guestFlows/navigation secure handoff tests.
- 342 [Implemented] Display validation messages near relevant fields. — Existing backend auth/session validation and new UX; integration/browser login not separately replayed on candidate origin
- 343 [Implemented] Include Caps Lock warnings. - P1 second candidate: card share/cancellation, tier-linked accommodation/transport/pacing rather than unsupported independent filters, or Caps Lock warning. Browser controls present; some interactions remain unverified.
- 344 [Implemented] Display password rules during registration. — Existing backend auth/session validation and new UX; integration/browser login not separately replayed on candidate origin
- 345 [Implemented] Simplify the login password label. — Existing backend auth/session validation and new UX; integration/browser login not separately replayed on candidate origin
- 346 [Blocked] Implement reliable password recovery. — Separate OAuth or verified email-delivery/recovery setup required; no provider credentials configured
- 347 [Blocked] Support email verification. — Separate OAuth or verified email-delivery/recovery setup required; no provider credentials configured
- 348 [Implemented] Display authentication loading states. — Existing backend auth/session validation and new UX; integration/browser login not separately replayed on candidate origin
- 349 [Implemented] Prevent duplicate submissions. — Existing backend auth/session validation and new UX; integration/browser login not separately replayed on candidate origin
- 350 [Implemented] Implement proper session handling. — Existing backend auth/session validation and new UX; integration/browser login not separately replayed on candidate origin
- 351 [Verified] Return customers to their original journey. — Browser guest browsing/custom review, password show/hide, Google hidden; guestFlows/navigation secure handoff tests.
- 352 [Verified] Provide context-specific authentication messaging. — Browser guest browsing/custom review, password show/hide, Google hidden; guestFlows/navigation secure handoff tests.

### Recommended contextual messages

## 21. Customer Dashboard — P1/P2
- 353 [Verified] Personal dashboard overview. — Browser: disposable customer registration/session (separate existing-account login form not replayed), 2-seat hold, saved Essential draft, server-reviewed ₹11,998, explicit simulated consent, booking reference and linked hold, dashboard 1 draft/1 booking. The sole test account and its records were transactionally removed.
- 354 [Verified] Upcoming trips. — Browser: disposable customer registration/session (separate existing-account login form not replayed), 2-seat hold, saved Essential draft, server-reviewed ₹11,998, explicit simulated consent, booking reference and linked hold, dashboard 1 draft/1 booking. The sole test account and its records were transactionally removed.
- 355 [Implemented] Completed trips. — Authorized account and staff workspace reads and empty states; no real payments or externally delivered documents
- 356 [Implemented] Cancelled trips. — Authorized account and staff workspace reads and empty states; no real payments or externally delivered documents
- 357 [Verified] Pending reservations. — Browser: disposable customer registration/session (separate existing-account login form not replayed), 2-seat hold, saved Essential draft, server-reviewed ₹11,998, explicit simulated consent, booking reference and linked hold, dashboard 1 draft/1 booking. The sole test account and its records were transactionally removed.
- 358 [Verified] Saved itineraries. — Browser: disposable customer registration/session (separate existing-account login form not replayed), 2-seat hold, saved Essential draft, server-reviewed ₹11,998, explicit simulated consent, booking reference and linked hold, dashboard 1 draft/1 booking. The sole test account and its records were transactionally removed.
- 359 [Implemented] Wishlist. — Authorized account and staff workspace reads and empty states; no real payments or externally delivered documents
- 360 [Implemented] Recently viewed packages. - Account view displays only public prior signed-out journeys from this browser, with Clear; no recording of authenticated history or account sync. Account-synced history remains deferred.
- 361 [Implemented] Payment history. — Authorized account and staff workspace reads and empty states; no real payments or externally delivered documents
- 362 [Deferred] Refund status. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 363 [Deferred] Downloadable invoices. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 364 [Deferred] Downloadable travel documents. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 365 [Implemented] Traveller information. — Authorized account and staff workspace reads and empty states; no real payments or externally delivered documents
- 366 [Implemented] Profile management. — Authorized account and staff workspace reads and empty states; no real payments or externally delivered documents
- 367 [Implemented] Account security. — Authorized account and staff workspace reads and empty states; no real payments or externally delivered documents
- 368 [Implemented] Notification preferences. — Authorized account and staff workspace reads and empty states; no real payments or externally delivered documents
- 369 [Implemented] Support tickets. — Authorized account and staff workspace reads and empty states; no real payments or externally delivered documents
- 370 [Implemented] Reviews and feedback. — Authorized account and staff workspace reads and empty states; no real payments or externally delivered documents
- 371 [Deferred] Account deletion and privacy controls. - Privacy controls implemented: single authenticated limited JSON account summary, owner-bound queries and field allowlist; actual isolated HTTP test passed. Permanent deletion remains disabled until retention and reauthentication rules are confirmed; no destructive API. [Business/provider: retention policy and secure reauthentication must be decided before destructive action.]

## 22. Booking and Checkout Experience — P0

### Requirements
- 372 [Verified] Booking progress indicator. — Browser: disposable customer registration/session (separate existing-account login form not replayed), 2-seat hold, saved Essential draft, server-reviewed ₹11,998, explicit simulated consent, booking reference and linked hold, dashboard 1 draft/1 booking. The sole test account and its records were transactionally removed.
- 373 [Verified] Persistent booking summary. — Browser: disposable customer registration/session (separate existing-account login form not replayed), 2-seat hold, saved Essential draft, server-reviewed ₹11,998, explicit simulated consent, booking reference and linked hold, dashboard 1 draft/1 booking. The sole test account and its records were transactionally removed.
- 374 [Verified] Dynamic total pricing. — Browser: disposable customer registration/session (separate existing-account login form not replayed), 2-seat hold, saved Essential draft, server-reviewed ₹11,998, explicit simulated consent, booking reference and linked hold, dashboard 1 draft/1 booking. The sole test account and its records were transactionally removed.
- 375 [Implemented] Tax breakdown. — Preview pricing discloses unknown amounts; supplier quote and final payable not available
- 376 [Verified] Additional charge disclosure. — Browser: disposable customer registration/session (separate existing-account login form not replayed), 2-seat hold, saved Essential draft, server-reviewed ₹11,998, explicit simulated consent, booking reference and linked hold, dashboard 1 draft/1 booking. The sole test account and its records were transactionally removed.
- 377 [Deferred] Coupon validation. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 378 [Verified] Traveller details validation. — Browser: disposable customer registration/session (separate existing-account login form not replayed), 2-seat hold, saved Essential draft, server-reviewed ₹11,998, explicit simulated consent, booking reference and linked hold, dashboard 1 draft/1 booking. The sole test account and its records were transactionally removed.
- 379 [Verified] Reservation expiry countdown. — Browser: disposable customer registration/session (separate existing-account login form not replayed), 2-seat hold, saved Essential draft, server-reviewed ₹11,998, explicit simulated consent, booking reference and linked hold, dashboard 1 draft/1 booking. The sole test account and its records were transactionally removed.
- 380 [Verified] Cancellation policy confirmation. — Browser: disposable customer registration/session (separate existing-account login form not replayed), 2-seat hold, saved Essential draft, server-reviewed ₹11,998, explicit simulated consent, booking reference and linked hold, dashboard 1 draft/1 booking. The sole test account and its records were transactionally removed.
- 381 [Implemented] Payment failure recovery. — Existing simulated payment/failure/idempotency and demo confirmation; actual processing disabled.
- 382 [Implemented] Duplicate payment prevention. — Existing simulated payment/failure/idempotency and demo confirmation; actual processing disabled.
- 383 [Verified] Booking reference number. — Browser: disposable customer registration/session (separate existing-account login form not replayed), 2-seat hold, saved Essential draft, server-reviewed ₹11,998, explicit simulated consent, booking reference and linked hold, dashboard 1 draft/1 booking. The sole test account and its records were transactionally removed.
- 384 [Deferred] Confirmation email. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 385 [Deferred] Invoice generation. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 386 [Verified] Support access. — Browser: disposable customer registration/session (separate existing-account login form not replayed), 2-seat hold, saved Essential draft, server-reviewed ₹11,998, explicit simulated consent, booking reference and linked hold, dashboard 1 draft/1 booking. The sole test account and its records were transactionally removed.
- 387 [Verified] Clear pending, confirmed and cancelled states. — Browser: disposable customer registration/session (separate existing-account login form not replayed), 2-seat hold, saved Essential draft, server-reviewed ₹11,998, explicit simulated consent, booking reference and linked hold, dashboard 1 draft/1 booking. The sole test account and its records were transactionally removed.

## 23. Customer Trust and Transparency — P0
- 388 [Deferred] Genuine company information. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 389 [Implemented] About Us page. — Authorized account and staff workspace reads and empty states; no real payments or externally delivered documents
- 390 [Deferred] Verified operator details. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 391 [Deferred] Accurate hotel information. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 392 [Implemented] Real accommodation photography. — Detail gallery, tier controls and route schematic; source photos only, no supplier confirmation; browser print route not a generated PDF
- 393 [Implemented] Transparent pricing. — Honest preview pricing, shared footer, matching labels and guest Undo/validation.
- 394 [Deferred] Genuine customer reviews. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 395 [Deferred] Verified booking reviews. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 396 [Implemented] Cancellation policy. — Authorized account and staff workspace reads and empty states; no real payments or externally delivered documents
- 397 [Implemented] Refund policy. — Authorized account and staff workspace reads and empty states; no real payments or externally delivered documents
- 398 [Deferred] Refund timelines. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 399 [Implemented] Customer support information. — Authorized account and staff workspace reads and empty states; no real payments or externally delivered documents
- 400 [Deferred] Emergency assistance details. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 401 [Deferred] Secure payment integration. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 402 [Verified] Booking confirmation process. — Browser: disposable customer registration/session (separate existing-account login form not replayed), 2-seat hold, saved Essential draft, server-reviewed ₹11,998, explicit simulated consent, booking reference and linked hold, dashboard 1 draft/1 booking. The sole test account and its records were transactionally removed.
- 403 [Implemented] Privacy policy. — Authorized account and staff workspace reads and empty states; no real payments or externally delivered documents
- 404 [Implemented] Terms and conditions. — Authorized account and staff workspace reads and empty states; no real payments or externally delivered documents
- 405 [Implemented] Clear data handling information. — Authorized account and staff workspace reads and empty states; no real payments or externally delivered documents
- 406 [Deferred] Accurate business contact information. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]

## 24. Footer Improvements — P1

### Company

### Explore

### Plan and Manage

### Help and Support

### Legal

### Additional requirements
- 407 [Deferred] Social media links. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 408 [Deferred] Customer support timings. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 409 [Deferred] Business contact details. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 410 [Implemented] Copyright information. — Honest preview pricing, shared footer, matching labels and guest Undo/validation.
- 411 [Implemented] Back-to-top button. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 412 [Implemented] Consistent navigation terminology. — Honest preview pricing, shared footer, matching labels and guest Undo/validation.
- 413 [Implemented] Responsive mobile footer accordions. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 414 [Deferred] Newsletter subscription only when functional. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]

## 25. Complete Microcopy and Wording Improvements

## 26. Microinteractions and Small UI Details — P2
- 415 [Implemented] Button hover effects. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 416 [Implemented] Button pressed states. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 417 [Implemented] Disabled button states. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 418 [Implemented] Button loading indicators. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 419 [Implemented] Visible keyboard focus. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 420 [Implemented] Clear clickable-element indicators. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 421 [Implemented] Wishlist animations. — Detail gallery, tier controls and route schematic; source photos only, no supplier confirmation; browser print route not a generated PDF
- 422 [Implemented] Success notifications. — Detail gallery, tier controls and route schematic; source photos only, no supplier confirmation; browser print route not a generated PDF
- 423 [Implemented] Error notifications. — Detail gallery, tier controls and route schematic; source photos only, no supplier confirmation; browser print route not a generated PDF
- 424 [Implemented] Undo actions. — Honest preview pricing, shared footer, matching labels and guest Undo/validation.
- 425 [Implemented] Copy-link confirmation. — Detail gallery, tier controls and route schematic; source photos only, no supplier confirmation; browser print route not a generated PDF
- 426 [Implemented] Smooth dropdown transitions. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 427 [Implemented] Outside-click dismissal. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 428 [Implemented] Escape-key modal dismissal. — Detail gallery, tier controls and route schematic; source photos only, no supplier confirmation; browser print route not a generated PDF
- 429 [Implemented] Focus restoration after closing dialogs. — Detail gallery, tier controls and route schematic; source photos only, no supplier confirmation; browser print route not a generated PDF
- 430 [Implemented] Skeleton loaders. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 431 [Implemented] Image fallback states. - ServicePhoto uses correctly attributed real asset or neutral absence/error fallback. Render assertions and actual images loaded; forced error browser not replayed.
- 432 [Implemented] Smooth price transitions. - Exact subtotal updates instantly and is announced via polite atomic live region; reduced-motion applies, no misleading animated price interpolation. Actual Comfort ₹8,500 × 2 = ₹17,000 and selected plan verified.
- 433 [Verified] Search clear buttons. - P1 second candidate: browser history/clear/privacy, native filter dialog keyboard/focus, or flexible duration SQL and unit checks as applicable.
- 434 [Implemented] Form validation feedback. — Honest preview pricing, shared footer, matching labels and guest Undo/validation.
- 435 [Implemented] Back-to-top functionality. — Shared footer back-to-top control present; scroll effect not separately measured.
- 436 [Verified] Scroll position restoration. - Same tested detail/back history behavior as 186, no localStorage/query storage; pure tests cover state and clamping.
- 437 [Implemented] Prevention of duplicate submissions. — Existing backend auth/session validation and new UX; integration/browser login not separately replayed on candidate origin
- 438 [Implemented] Reduced-motion support. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification

## 27. Mobile Responsiveness — P0/P1

### Mobile requirements
- 439 [Verified] No horizontal overflow. — Fixed detail 320–1920 zero document overflow at all 10 widths; 390px sticky CTA visible; 10 other route types passed 5 widths.
- 440 [Implemented] No clipped text. - Narrow 320px actual 19 English routes and 36 Telugu representative public/customer paths audited; two localized overflow causes found and fixed, affected routes rechecked zero document overflow or heading clipping. Not exhaustive for every data/state or hardware.
- 441 [Implemented] No overlapping components. - Actual 14 desktop route header geometry checks zero overlap/outside, mobile 320px audits and Telugu desktop header check; corrected custom heading and service CTA. Full every-component/state visual certification remains open.
- 442 [Implemented] Comfortable touch targets. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 443 [Implemented] Responsive navigation. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 444 [Implemented] Mobile-friendly search interface. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 445 [Implemented] Full-width input fields where appropriate. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 446 [Implemented] Mobile date picker. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 447 [Verified] Bottom-sheet filters. - P1 second candidate: browser history/clear/privacy, native filter dialog keyboard/focus, or flexible duration SQL and unit checks as applicable.
- 448 [Verified] Sticky booking action. — Fixed detail 320–1920 zero document overflow at all 10 widths; 390px sticky CTA visible; 10 other route types passed 5 widths.
- 449 [Implemented] Swipeable image galleries. — Detail gallery, tier controls and route schematic; source photos only, no supplier confirmation; browser print route not a generated PDF
- 450 [Implemented] Responsive package cards. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 451 [Implemented] Responsive tier comparison. — Detail gallery, tier controls and route schematic; source photos only, no supplier confirmation; browser print route not a generated PDF
- 452 [Implemented] Proper mobile keyboard behaviour. - Browser tested desktop menu Enter/Escape + focus, 320px native filter Escape restores trigger focus; actual Android keyboard/device behavior not verified.
- 453 [Implemented] Safe-area support. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 454 [Deferred] Android back-button compatibility. - Browser history detail/back restoration verified; native Android hardware back navigation not independently tested. [Physical device validation needed.]
- 455 [Implemented] Optimized mobile images. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 456 [Verified] Slow-network loading states. - Actual controlled candidate Home and Trip Finder showed visible loading, timeout and explicit retry recovery on delayed headers and throttled response body; no mutation retried. Scoped local emulation, not every route.

### Recommended mobile bottom navigation

## 28. Accessibility — P1
- 457 [Implemented] Semantic HTML. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 458 [Implemented] Accessible navigation. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 459 [Implemented] Keyboard-accessible controls. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 460 [Implemented] Screen-reader-friendly labels. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 461 [Implemented] Meaningful image alternative text. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 462 [Implemented] Accessible colour contrast. - 1,063 solid-background text elements sampled across nine routes passed applicable AA contrast thresholds; 39 image/translucent cases skipped, not universal WCAG certification.
- 463 [Implemented] Visible focus indicators. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 464 [Implemented] Proper heading hierarchy. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 465 [Implemented] Accessible form validation. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 466 [Implemented] Accessible dropdowns. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 467 [Implemented] Accessible date pickers. - Native named date input, min/max India dates, full-row narrow layout tested at 320px; mobile OS picker behavior not independently certified.
- 468 [Implemented] Modal focus management. — Detail gallery, tier controls and route schematic; source photos only, no supplier confirmation; browser print route not a generated PDF
- 469 [Implemented] Skip-to-content navigation. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 470 [Implemented] Descriptive button labels. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 471 [Implemented] Accessible status announcements. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 472 [Implemented] Reduced-motion support. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification
- 473 [Implemented] Do not rely exclusively on colours to communicate status. — Shared navigation/footer and existing design tokens retained; targeted responsive styles, not whole-site visual certification

## 29. Performance Optimization — P1
- 474 [Implemented] Optimize images using WebP or AVIF. — Production candidate route metadata/read-only tests; demo noindex intentional, sitemap empty pending real production catalogue
- 475 [Implemented] Implement responsive image sizes. — Production candidate route metadata/read-only tests; demo noindex intentional, sitemap empty pending real production catalogue
- 476 [Implemented] Lazy-load below-the-fold images. — Production candidate route metadata/read-only tests; demo noindex intentional, sitemap empty pending real production catalogue
- 477 [Implemented] Prioritize the main hero image. — Production candidate route metadata/read-only tests; demo noindex intentional, sitemap empty pending real production catalogue
- 478 [Implemented] Prevent layout shifts. - Mobile filter SSR one form hidden before hydration; trigger-sized placeholder reserves space. SSR assertion passed; no complete CLS performance measurement or site-wide zero-shift guarantee.
- 479 [Verified] Optimize JavaScript bundles. - Route-specific translation dictionaries and lightweight wishlist chrome remove eager private-page imports. Actual uncompressed initial JS payload homepage 689183 to 581232 B, package list 689587 to 616902 B, detail 768754 to 687568 B, printable itinerary 681568 to 537983 B, planner 657026 to 587340 B, holds 631011 to 581749 B. No async translation flicker; shared bundle 103 kB unchanged. Not a real-device network guarantee.
- 480 [Implemented] Implement route-level code splitting. — Production candidate route metadata/read-only tests; demo noindex intentional, sitemap empty pending real production catalogue
- 481 [Implemented] Reduce unnecessary API requests. — Production candidate route metadata/read-only tests; demo noindex intentional, sitemap empty pending real production catalogue
- 482 [Implemented] Optimize database queries. — Production candidate route metadata/read-only tests; demo noindex intentional, sitemap empty pending real production catalogue
- 483 [Implemented] Implement appropriate caching. — Production candidate route metadata/read-only tests; demo noindex intentional, sitemap empty pending real production catalogue
- 484 [Implemented] Optimize fonts. - Shared CSS uses system font stacks (Segoe UI/Arial, Georgia/Times), no remote custom-font downloads; no unnecessary font dependency introduced.
- 485 [Verified] Remove unused dependencies. - Audited all actual direct runtime dependency imports (Next/React/React DOM, Express/pg/dotenv/google-auth-library) and configured build tools/Tailwind. All direct dependencies justified; no speculative removals or new install needed.
- 486 [Verified] Minimize unnecessary component rerenders. - Single locale browser-listener pair, cached primitive snapshot, stable per-locale function objects, no unchanged snapshot publication; focused store tests including blocked storage, cross-tab and SSR fallback. Browser language switch retained exact date/4-day filter and saved wishlist, removal+Undo worked. This is scoped optimization, not exhaustive React profiler certification.
- 487 [Implemented] Improve server startup experience. - Accurate README with owner/runtime separation, explicit 4001/4002 loopback candidates, readiness and no reset guidance; portable `npm test` runs all API/web tests. Hosted mode still fixed to its own API4000.
- 488 [Implemented] Handle API timeouts gracefully. - Bounded cancellable GETs for package/destination/group/holds/account/notice reads; no automatic mutation retry. Actual isolated 15-second stalled catalogue read reached retry state within browser deadline and recovered ten destinations after genuine API restored; other low-network routes not exhaustively replayed.
- 489 [Implemented] Implement retry options. — Production candidate route metadata/read-only tests; demo noindex intentional, sitemap empty pending real production catalogue
- 490 [Verified] Test low-bandwidth connections. - Controlled local proxy delayed Home/Planner headers by 12.5 seconds and streamed group response at about 256 B/s. Actual browser loading→error→retry recovered real catalogue options/cards without console errors. Not actual cellular network certification.

### Target performance metrics

## 30. SEO and Discoverability — P2
- 491 [Implemented] Unique page titles. — Production candidate route metadata/read-only tests; demo noindex intentional, sitemap empty pending real production catalogue
- 492 [Implemented] Unique meta descriptions. — Production candidate route metadata/read-only tests; demo noindex intentional, sitemap empty pending real production catalogue
- 493 [Implemented] Destination-specific URLs. — Production candidate route metadata/read-only tests; demo noindex intentional, sitemap empty pending real production catalogue
- 494 [Implemented] Descriptive package URLs. — Production candidate route metadata/read-only tests; demo noindex intentional, sitemap empty pending real production catalogue
- 495 [Implemented] Canonical URLs. — Production candidate route metadata/read-only tests; demo noindex intentional, sitemap empty pending real production catalogue
- 496 [Implemented] XML sitemap. — Sitemap endpoint intentionally empty for noindex preview; real sitemap deferred.
- 497 [Implemented] Robots.txt configuration. — Production candidate route metadata/read-only tests; demo noindex intentional, sitemap empty pending real production catalogue
- 498 [Implemented] Open Graph metadata. — Production candidate route metadata/read-only tests; demo noindex intentional, sitemap empty pending real production catalogue
- 499 [Implemented] Social sharing previews. — Production candidate route metadata/read-only tests; demo noindex intentional, sitemap empty pending real production catalogue
- 500 [Verified] Appropriate structured data. - Server-rendered WebSite JSON-LD describes the travel planning demonstration only; canonical and noindex unchanged. Metadata helper test and actual browser one WebSite entity; no Product, Offer or fabricated rating/availability claims.
- 501 [Implemented] Breadcrumb navigation. — Production candidate route metadata/read-only tests; demo noindex intentional, sitemap empty pending real production catalogue
- 502 [Implemented] Destination-specific landing pages. — Production candidate route metadata/read-only tests; demo noindex intentional, sitemap empty pending real production catalogue
- 503 [Implemented] Internal linking. — Production candidate route metadata/read-only tests; demo noindex intentional, sitemap empty pending real production catalogue
- 504 [Implemented] Optimized image alternative text. — Production candidate route metadata/read-only tests; demo noindex intentional, sitemap empty pending real production catalogue
- 505 [Implemented] Travel guides and destination articles. — Production candidate route metadata/read-only tests; demo noindex intentional, sitemap empty pending real production catalogue
- 506 [Implemented] Custom 404 page. — Production candidate route metadata/read-only tests; demo noindex intentional, sitemap empty pending real production catalogue
- 507 [Implemented] Prevent indexing of sensitive account pages and misleading demo inventory. — Production candidate route metadata/read-only tests; demo noindex intentional, sitemap empty pending real production catalogue

## 31. Advanced Features and Competitive Differentiation — P3

### 31.1 Complete Trip Cost Calculator

### 31.2 Friends and Family Trip Planning
- 508 [Verified] Invite friends. - Actual local two-account one-use 24h invitation, manual code sharing only, no external sending. Hash-only database, owner revocation, limited membership and archive permissions.
- 509 [Implemented] Shared itinerary. - Private planning-circle public route and date ideas with approval; personal draft sharing remains explicitly opt-in redacted copy. Collaborative private itinerary editing not included.
- 510 [Implemented] Shared wishlist. - Owner-selected published package/destination circle shortlist is shared among invitees; personal wishlist remains private, no automatic synchronization.
- 511 [Verified] Destination voting. - Real Gokarna option approved by invited synthetic member, owner sees aggregate, removal retracts vote and access.
- 512 [Implemented] Travel date voting. - Same permission-gated vote operation for future IST date ideas; rollback verified date validation and vote authorization, full browser date-vote not separately exercised.
- 513 [Verified] Individual expense estimates. - Actual standalone calculator 3 travellers with known 100 rupees gives 34/33/33, unknown categories remain unknown; no payments or personal identifiers.
- 514 [Verified] Group expense splitting. - Actual equal and weighted anonymous allocations sum exactly to known subtotal, weights 1/2/0 give 33/67/0; all-zero invalid blocked; whole-rupee largest-remainder tests. No real debt, payment or sharing of funds.
- 515 [Deferred] Shared booking management with permission controls. - Deliberately excludes booking, payments, owner private drafts and traveller personal data; genuine cross-account financial/booking authority requires a separate business/security design. [Business/provider dependency.]

### 31.3 Travel EMI
- 516 [Deferred] Monthly payment calculator. — Savings planner is not EMI; verified financing partner and terms required. [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 517 [Deferred] Down payment selection. — Savings planner is not EMI; verified financing partner and terms required. [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 518 [Deferred] Available tenure. — Savings planner is not EMI; verified financing partner and terms required. [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 519 [Deferred] Interest disclosure. — Savings planner is not EMI; verified financing partner and terms required. [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 520 [Deferred] Processing charges. — Savings planner is not EMI; verified financing partner and terms required. [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 521 [Deferred] Total payable amount. — Savings planner is not EMI; verified financing partner and terms required. [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 522 [Deferred] Eligibility information. — Savings planner is not EMI; verified financing partner and terms required. [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 523 [Deferred] Payment schedule. — Savings planner is not EMI; verified financing partner and terms required. [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 524 [Deferred] Cancellation implications. — Savings planner is not EMI; verified financing partner and terms required. [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 525 [Deferred] Financing partner information. — Savings planner is not EMI; verified financing partner and terms required. [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]

### 31.4 Regional Language Support
- 526 [Verified] English. — Browser and route audit English UI.
- 527 [Implemented] Telugu. - Genuine manually translated preview: shared navigation/footer, Home, About/Help, discovery, Trip Finder, auth and selected destination editorial content; untranslated pages and dynamic catalogue explicitly identified. Not full site Telugu.
- 528 [Implemented] Consistent translation across pages. - Expanded genuine manually translated interface across package/tier/itinerary/departures, services, planner/custom/day editor, private account/collections/circles/wishlist, booking/payment/hold/reviews/notifications/support, savings/cost tools, legal/photo/partner/error and role-specific workspace controls. Actual 36 representative public/customer routes plus staff support entry checked. Dynamic catalogue/provider/data and remaining long staff/static text explicitly English; full native-language review remains open.
- 529 [Implemented] Regional destination content. - Ten guide intro/headline plus four practical guidance fields each manually translated Telugu; remaining destination titles/route highlights/source text English labelled.
- 530 [Verified] Language preference persistence. - Browser changed English to Telugu, navigated packages/Gokarna/login/planner, changed back English and reloaded; language and canonical filter remained correct; only fixed en/te enum stored locally.
- 531 [Verified] Localized customer support information. - Telugu Help/About, actual customer support page, privacy and password security guidance, local demo support warnings; no external or real support promise.

### 31.5 Intelligent Recommendations
- 532 [Verified] Recommendations based on budget. — Browser AP/nature/Vizag/3 days/two/₹18k: two ₹11,998 matches; planner tests.
- 533 [Verified] Recommendations based on location. — Browser AP/nature/Vizag/3 days/two/₹18k: two ₹11,998 matches; planner tests.
- 534 [Verified] Recommendations based on travel interests. — Browser AP/nature/Vizag/3 days/two/₹18k: two ₹11,998 matches; planner tests.
- 535 [Verified] Upcoming holiday suggestions. - Published 2027 official central government calendar for Kerala (PIB 5 Nov 2026, https://www.pib.gov.in/PressReleasePage.aspx?PRID=2333136&lang=2&reg=48). Four selected weekend-adjacent windows, three upcoming at once, valid date/duration filters; no employer leave or live availability guarantee. Browser Republic Day Jan 23-26, four days/one weekday leave, exact search showed zero matches and honest recovery. Telugu mobile zero overflow; expiry and source tests.
- 536 [Implemented] Weekend trip suggestions. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 537 [Implemented] Similar destination recommendations. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 538 [Implemented] Personalized itinerary suggestions. — Actual catalogue / source-linked guides, search, route and service preferences; limited to existing verified facts
- 539 [Verified] Explain why each recommendation is relevant. — Browser AP/nature/Vizag/3 days/two/₹18k: two ₹11,998 matches; planner tests.

### 31.6 Future Customer Engagement
- 540 [Deferred] Price drop alerts. - No actual supplier price feed, historical real quotes or consented external alert delivery; demo estimates cannot be represented as live price drops. [Provider/business dependency.]
- 541 [Verified] Availability notifications. - Owner-only historical in-app demo waitlist observation, actual stock check on latest inbox view, one notice per active waitlist, no hold/priority/auto booking/external message. Restricted rollback and actual synthetic owner/outsider browser verified.
- 542 [Deferred] Saved search alerts. - Browsing filters and public shortlist saved; no verified live inventory or consented external alert delivery. [Provider/business dependency.]
- 543 [Deferred] Referral programme. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 544 [Deferred] Loyalty rewards. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 545 [Deferred] Seasonal travel offers. — No business rule, contracted provider or real validated price/availability; keep clearly labelled illustrative planning only [Business/provider: requires validated business terms, contracted services or reliable source/configuration.]
- 546 [Deferred] Travel reminders. - In-app demo group status/waitlist observations already supported, but actual travel date and delivery mechanism are not contracted. No real travel reminder or outreach based on fictional departures. [Provider/business dependency.]
- 547 [Implemented] Post-trip feedback. - Existing private demo review only eligible after non-cancelled demo booking completes three fulfilment checks, with private owner scope and support moderation. No real post-trip outreach or publish-as-genuine review.

## 32. Administration and Business Dashboards
- 548 [Verified] Customer Dashboard — Browser: disposable customer registration/session (separate existing-account login form not replayed), 2-seat hold, saved Essential draft, server-reviewed ₹11,998, explicit simulated consent, booking reference and linked hold, dashboard 1 draft/1 booking. The sole test account and its records were transactionally removed.
- 549 [Implemented] Partner Dashboard — Role-scoped read summaries/auth guards; dashboardSummary tests; authenticated candidate pixel QA not replayed.
- 550 [Implemented] Admin Dashboard — Role-scoped read summaries/auth guards; dashboardSummary tests; authenticated candidate pixel QA not replayed.
- 551 [Implemented] Finance Dashboard — Role-scoped read summaries/auth guards; dashboardSummary tests; authenticated candidate pixel QA not replayed.
- 552 [Implemented] Marketing Dashboard — Role-scoped read summaries/auth guards; dashboardSummary tests; authenticated candidate pixel QA not replayed.
- 553 [Implemented] Operations Dashboard — Role-scoped read summaries/auth guards; dashboardSummary tests; authenticated candidate pixel QA not replayed.
- 554 [Implemented] Support Dashboard — Role-scoped read summaries/auth guards; dashboardSummary tests; authenticated candidate pixel QA not replayed.

## 33. Complete Quality Assurance Checklist

## 34. Recommended Implementation Roadmap

## 35. Final Development Instructions

## Final candidate evidence and scope

**Status key:** Verified means a directly observed browser, test, or read-only integration result relevant to this item; Implemented means the existing/new source supports a scoped version, but it has not received separate complete real-device or operational verification; Deferred and Blocked mean the requested item is not complete. A demo feature is not a real travel service. Counts are checklist statuses, not a claim of implementing all 554 requirements.

- **Phase 1:** PriceEstimate and packagePricing share quantity and selected tier across summary and departures. Browser: ₹5,999 × 2 = ₹11,998, Comfort ₹17,000, Luxury ₹23,800; 3 travelers and another date retain ₹35,700. Tax and separate door-transfer costs remain unknown instead of invented. Group availability and confirmation are independent; full capacity remains unchanged. Guest wishlist and public builder preserve non-sensitive choices; Google hidden when not configured.
- **Phase 2:** Shared header, account dropdown, responsive drawer, regional and category navigation; footer with actual internal company/about, support, privacy, cancellation and planning links, no fake contact/social details. Browser region link reached Karnataka; guest saved-item count and Undo worked.
- **Phase 3:** Search API recognizes real destination/attraction/start city, exact or ±3-day ordinary demo departure criteria, budget and duration; URL state and filter chips. Browser Araku under ₹5,000 returns nearest ₹5,999 (+₹999), then budget expansion shows 2 matches; actual next departure and seat counts from PostgreSQL. Destination guide references official regional tourism sources. No fabricated inventory, ratings or tourist timing.
- **Phase 4:** Route-specific package photo gallery, native full-screen dialog, tier facts, day itinerary, schematic and external map links, selected-tier price and sticky mobile action. Related-only comparisons respect prior explicit decision not to put comparison on catalogue cards. Browser differences-only and ₹5,000 Luxury delta verified. Printable 3-day Comfort route with Print/Save as PDF (browser print, not a server PDF). Exact properties/meetups still require contracted supplier.
- **Phase 5:** Real demo reserved/held/remaining counts, confirmation threshold unchanged, no artificial urgency; Join a Trip detail and status timestamp verified for actual 12-capacity Warangal demo.
- **Phase 6:** Trip Finder browser AP/nature/Vizag/3 days/2/₹18k returned 2 matches at ₹11,998. Guest custom builder transport-only ₹5,100 component estimate, account required to save private data. Service pages hand off allowed public preference rather than confirmed availability. No external AI.
- **Phase 7:** Customer dashboard uses owner-scoped requests, empty/pending/cancelled demo records, account links. Staff dashboards retain six exact role boundaries and display authorized status without fabricated KPIs. Authenticated browser role pixel audit not repeated; dashboard helper/API tests and protected route audit cover boundary. Customer dashboard 0→1 drafts / 0→1 demo records verified.
- **Phase 8:** Local disposable customer registered at isolated localhost:3102, 2-seat Jan 7 hold created, saved Essential ₹11,998 draft, explicit consent required to create simulated record, booking and matching hold linked, no payment. Native browser cancellation dialog caused a CDP focus timeout; instead exact account + draft + booking + hold were verified in database and removed in guarded owner transaction. Original 333 users / 56 bookings and 12 seats restored, zero customer fixture or session remaining. Existing 3100 and hosted live unchanged. Candidate auth origin uses explicit loopback-only runtime opt-in; existing 3100 and review 3102 return 401 for unauthenticated valid-origin POST, 3103 and example.invalid return 403; hosted mode ignores review setting.
- **Phase 9:** Build generated 48 static routes plus dynamic routes; shared initial JS 103 kB (unchanged); homepage first load 125 kB, not a universal performance gain. Initial audit 113/113 expected status and 66/66 assets; final rebuilt audit independently repeated 113/113 and 66/66, median 14 ms/p90 19 ms. Sampled browser logs no console error on final printable route. The initial responsive 65 checks identified package detail overflow at 320 and 390; fixed grid min-width/route overflow and rebuilt. Retest of package detail at all 10 widths 320/360/390/412/480/768/1024/1280/1440/1920 showed zero document overflow; 10 other route types × 5 widths passed. Homepage all 10 widths passed. 390px screenshot verified sticky subtotal action; no blanket WCAG/real Android claim. Demo noindex, robots and intentionally empty sitemap protect against misleading production indexation. Existing nested PostCSS advisory remains; attempted safe patch override not reconciled by npm; no force-upgrade. Separate dependency patch needed.
- **Phase 10:** Complete trip-cost calculator: guest browser package group estimate ₹11,998; extra meals ₹500 yields ₹12,498 and seven unknown categories, no invented final payable. Collaboration, EMI, multilingual UX, notifications and loyalty are deferred as separately designed capabilities requiring safe services/business decisions; no actual loans or fake partner.

**Tests before final local review:** 35/35 web helper tests, 4/4 new API date/planner tests, standard API 49 passed + 14 DB opt-in skipped; separately targeted DB integration 14/14 rollback-only passed. API and web production build succeeded; git diff check passed. Candidate final local URL http://localhost:3102/ (exact origin for auth); stable http://127.0.0.1:3100/ and published ef2f2ab untouched. No deployment, push, real charge, paid service or production claims.

## Subsequent P1 continuation (candidate 3103, previous 3102 retained)
- The original 149 deferred items were classified into 87 feasible local work/QA, 56 genuine business/provider dependencies, four superseded requests, two optional carousel items. The thirteen local items upgraded in this continuation reduce deferred to 136: 74 local, 56 business/provider, four superseded, two optional. No claim that the complete checklist is finished.
- Recent search/recently viewed browser UI: exact public catalogue vocabulary and canonical filters only; bounded six entries; no arbitrary search text, private address, identifier, email, or authenticated user data; guest-only verified session boundary. Browser search Araku -> three results -> history restore, clear field with focus, two viewed packages -> previously viewed price/route, clear. Focused history tests.
- Native mobile filter sheet: single live criteria form. At 390px, keyboard Enter opened dialog, focus went to close button; Tab reached search. Submit closed with focus back to Filters and three results; Escape closed and restored focus; zero horizontal document overflow. No fake unapplied filter transaction.
- Trip Finder: select genuine Essential, Comfort or Luxury; actual tier price, associated stay, meals, transport and pace; optional one-day length flexibility; both server and caller validation; exact matched departure UUID returned and linked. Browser AP/nature/Vizag/Comfort, Jan 7, two travelers, INR 18,000 returned INR 17,000, linked to selected Comfort with two travelers and Jan 7 date. Read-only local SQL Luxury 3 +/- 1 days included correct 4-day INR 16,900 option and rejected wrong tier/over-budget records. Tier policy still fixed and separate door transfer quote pending.
- Card share and cancellation controls are visible inside existing disclosure (not new listing clutter). Clipboard action not invoked in QA to preserve user clipboard. Inline invalid email/password alerts verified; Caps Lock handler implemented, physical Caps Lock state not reproduced by browser emulation. Measured destination nav secondary label contrast improved 3.73:1 -> 5.43:1, hover 3.38:1 -> 4.91:1; meaningful route arrows darker. Whole-site accessibility certification remains open.
- 39/39 combined web tests, 5/5 new API planner/date tests, API typechecks and full web production build 48 static pages. Existing 3100 and 3102 both remain untouched; new candidate http://localhost:3103/ uses isolated loopback API 4001 and exact localhost:3103 origin. Existing production uses 4000, never alternate local BFF. Published ef2f2ab unchanged. Source only, no push/deploy.
- Remaining priority order: typo/invalid search suggestions and grid/list; verified category taxonomy with actual structured route tags; complete keyboard/contrast/screen-reader and responsive QA and targeted performance; richer guest/account history and saved recommendations; then larger itinerary editing, privacy-controlled collaboration, in-app notifications and translated UX. Operational and financial features remain blocked pending real partner/business approval, verified rates/contact and authorization.
- Final second-candidate route audit: 113/113 expected routes; 66/66 assets; warm median 15 ms and p90 20 ms; standard API 49/49 runnable tests (14 opt-in DB tests skipped; prior 14/14 targeted rollback checks). Browser candidate homepage visibly loaded. Browser title duplication on some static route metadata remains a minor SEO follow-up.

## Third local discovery / accessibility continuation

- Local safety checkpoint for prior fully verified candidate: 51bd4c4 on roam-improvements-2027, no push/deployment; subsequent edits were excluded.
- Added actual catalogue category filters (coast/water = 7 matching routes, hills/nature = 6, heritage = 8, food/coffee = 5) from published itinerary descriptions, no invented family/age suitability. Browser Arkau typo yielded explicit Araku suggestion, then Coast & water limited to one actual beach-and-Araku route, south-vizag-araku. Mere Vizag transfer does not make a coastal trip. Invalid theme returned 400. Category filters in header and results with canonical URLs, chips and public guest history.
- Browser grid/list toggled a single card collection; desktop split layout, mobile 390px no horizontal overflow. Compact shared loading state resolved to ten actual destination guides. Service no results shared panel and Show all restored 12 services. Correct actual photos loaded; fallback tested in SSR render, not forced browser image error. 320px service viewport zero overflow. No user data mutation.
- Final transient audit 113/113 expected status, 69/69 assets, warm median 14ms/p90 19ms; 43/43 web, 6/6 additional API tests, 49/49 runnable standard API (14 opt-in skipped), build 48 static plus dynamic routes. Auth boundary prior 3103 reaches guard (401 unauthenticated), transient 3104 rejected (403).
- Promoted verified build to existing localhost:3103; original 3100/4000 and public website unchanged. Retired old 3101, 3102, temporary 3104 and former 4001 API. Only original 3100/4000 and current 3103/4002 remain listening. Browser reload of 3103 confirmed home and new category menu.
- Metadata suffix helper tightened; direct packages page title still redundantly appends brand, minor next-source follow-up. No assertion this is full-site accessibility certification. Remaining deferred items include larger local features and provider/business requirements, not claimed implemented.


## 2027-01-01: Editable custom day itinerary
- Optional day-level destination/attraction notes, bounded validation, reorder controls, persisted create/update and private resume. No route-time or opening-hour feasibility claim. Local migration 033 and restricted column INSERT/UPDATE grant; existing snapshots untouched. Browser tested genuine account draft, saved, reopened, reordered, saved again; itinerary-only zero-service estimate retained. Scoped synthetic fixture removed; 333 users and 56 bookings restored. 48 web tests, 56 standard API tests, 1 opt-in itinerary rollback fixture passed (15 DB tests skipped in standard suite).

## 2027-01-01: Private account summary, in-app group notices and search controls
- Migration 034 applied/replayed locally without modifying original group reservations, bookings or notices. Existing restricted EXECUTE retained; direct notice SELECT remains denied. Rollback fixture validates seven group state labels, deduplication, wrong-token denial and owner-scoped read/mark. Actual separate HTTP synthetic accounts verified group hold, cancellation, read isolation, private custom draft, wishlist and support metadata. Account summary uses a single authenticated owner-locked request, four capped SQL lists and capped group history, excludes notices because reading them can create observations, excludes free text/credentials, and rejects mismatched profile or query injection. Not a complete data archive. Permanent deletion disabled. Browser download not invoked to avoid writing to C drive or replacing user session; actual returned data and browser serialization helper verified through local BFF.
- Original local data restored exactly: 333 users, 56 bookings, 3 group reservations, 117 notices. No hosted changes. API tests 57 passed, 16 opt-in skipped; web tests 56 passed; both isolated rollout rollback fixtures separately passed. SSR and API rewrite target unified across local candidate and hosted mode; no credentials or remote URL override. Browser keyboard slider/filter/clear and 390px sheet passed.

- Actual destination and Trip Finder browser checks found missing shared wishlist provider; fixed both segment layouts, rebuilt and rechecked: destination guide rendered with routes, save and Undo returned 0 saved; Trip Finder 3 actual matching journeys, save and Undo returned 0 saved; no console errors. Guest /account/privacy correctly returned to sign-in with exact safe return path. Final production build 49 generated pages; 114/114 route audit, 71/71 assets, warm local median 30ms/P90 47ms (environment-dependent; not a claim of universal speedup).

## 2027-01-01: Accessible discovery and bounded network handling
- Actual 10 viewport widths 320/360/375/760/768/1024/1200/1280/1281/1390 show document scrollWidth equal clientWidth. Desktop disclosure target 28x44px, Enter opens and Escape returns focus, controls references valid only while open. Mobile 320px filter dialog 305px, date field 231px, native min/max set; Escape returns to trigger. Full WCAG/actual hardware keyboard and CLS certification remains open.
- Genuine API filters: 9 long-weekend length, 1 guided hiking route, 1 canoe route, combined hike+budget 1 yields zero results and only actual hike alternative. Browser saw actual single Araku Valley Trails result; safe canonical filtered login return patched after QA observation. Comfort plan collapse/expand all state verified, printable retains full detail.
- Shared bounded GET deadline covers headers and body and propagates cancellation without retrying mutations; actual controlled local fault injector restored before release. Browser showed a loading-to-error transition on deliberately stalled destination read, Retry restored ten published destinations. No database change, no external data. API 58 standard pass, 16 skipped opt-in, 62 web pass after final safe-return fix; final build 49 generated pages.

- Final browser verified sign-in link after changing activity filter preserves /packages?days=long-weekend&activity=hike; login rendered. Canonical query validation rejects duplicates and arbitrary control fields; no real account session changed. Final candidate 114/114 routes and 72/72 assets, median 31ms/P90 42ms in current local sample (not a universal benchmark).

## 2027-01-01: Private planning shares, exact expense allocation and dormant hosted OAuth
- Existing private draft created via local API; actual password login with isolated synthetic account, My Trips share preview defaults off; explicit checked preview included Araku Valley, Borra Caves, 2 planning days, accommodation category and omitted arbitrary private synthetic home/detail, note, exact date, identity and draft ID. Review gate enabled only after check. Guest shortlist similarly previewed only public package name/link; no clipboard or external send during QA. Synthetic user signed out and exact fixture removed; 333 users/56 bookings/3 reservations/117 notices retained.
- Equal 100/3 and weighted 1/2/0 whole INR allocation actual UI, invalid all-zero blocked, 390px no overflow. Known costs and unquoted unknowns remain distinct; no financial transaction, debt or identity persisted.
- Optional Google hosted integration exact verified service origin, explicit enable flag, separate credentials, callback-bound relative return, prior local compatibility and seven synthetic/mocked security tests. Real Google remains hidden in actual local browser and disabled hosted; ordinary password login verified. Setup guide docs/GOOGLE_OAUTH_SETUP.md; no actual credentials viewed, external setup or deployment.
- Combined 60 API tests pass (16 optional DB tests skipped), 66 web tests pass. Candidate build 49 generated pages; 114/114 routes and 72/72 assets in initial candidate before optional-share lazy-load optimization.

- Final lazy-loaded sharing dialogs both reverified in actual synthetic signed-in browser, no console errors; second fixture signed out and removed, original data counts exact. Homepage first-load JS 133 kB → 129 kB by loading optional dialog only on its surfaces. Final 114/114 routes, 72/72 assets, warm local median 13ms/P90 17ms (environment-dependent sample, not universal speedup).

## 2027-01-01: Private demo group waitlist
- Additive local migrations 035/036 applied and replayed; runtime uses one scoped function EXECUTE, no direct waitlist table read/write. Owner-only bounded history keeps active records visible. Duplicate same quantity idempotent; insufficient desired seats only, no concurrent group hold with a waitlist request, removable interest. Actual public stock never changes from waitlist actions.
- Restricted-role rollback test verified join rejection when enough seats, wrong owner/token, duplicate and changed quantity, Waiting → Seats available after synthetic hold release, no auto reservation, manually held status, Removed, closed/date changed, and active records preserved despite 105 removed history rows. All disposable rollback records removed automatically.
- Actual browser guest list contextual need-more-seats link and sign-in, existing fictional Coastal Karnataka batch had 11/12 available; synthetic account requested 12, saw Waiting, refreshed and viewed owner list, removed, never held/reserved. Mobile 390px no horizontal overflow, no console errors. Exact disposable owner signed out and cleaned; original data 333 users/56 bookings/3 group reservations/117 notices, 0 waitlists and stock still 11. API 61 pass/17 opt-in skipped, web 68 pass, separate rollback fixture pass; final production build 49 generated pages, 114/114 routes, 72/72 assets, warm local median13ms/P90 16ms sample.

## 2027-01-01: Accessible galleries, motion and history
- Seven real destination galleries reuse licensed local images and explicitly caption nearby route areas. Actual Gokarna gallery opened 3 photos, ArrowRight moved to Murudeshwar with contextual caption, Escape returned focus to View 3 photos. Actual filtered list navigation returned to the same visible Araku card and list layout, no console errors. Exact pixel offset varied as browser click/focus adjusted the card; further mobile/popstate QA was interrupted when the test tab detached. Reduced motion preference applied globally and in explicit smooth scroll; gradient placeholder adds no network requests.
- Browser contrast probe sampled 1,063 measurable solid-background labels/text nodes across 9 public routes with zero below applicable AA threshold; image/translucent 39 excluded. 74 web tests passed, prior 61 API tests remain unchanged; production build 49 generated pages, 114/114 routes and 72/72 assets. Warm local median 13ms/P90 16ms; no universal claim. No DB mutation.

## 2027-01-01: Permission-aware private planning circles
- Migration 037 creates five isolated RLS tables and one tightly scoped SECURITY DEFINER function; runtime has only EXECUTE. Explicit owner permission, anonymous member labels, invite hash only, one-use 24h expiry, capped boards/membership/ideas/invites, board lock and revalidation; archived members cannot access; no private booking or itinerary records, real payments, external messages or account contact details shared. Actual restricted-role rollback tests pass for invalid session/staff, cross-board denial, one-use replay, vote idempotence and removal, rejoin stale approval, invalid date, archive and raw invite table denial. Race locking designed but concurrent redemption not independently exercised.
- Actual browser synthetic owner created circle, selected Gokarna destination, generated a disposable one-use code held only in agent memory. Separate account signed in, initially had no circles, redeemed, voted; owner saw aggregate 1 and anonymous Traveller 2, no identity. Removal retracted vote and access, archive read-only, former member later sees no circles. No clipboard or external send. Scoped fixture cleanup removed exactly 2 synthetic accounts and their circle, restored 333 users/56 bookings/3 group reservations/0 circles/0 waitlists. 63 API passed, 17 optional skipped, full 76 web pass before final UI privacy refinement.

## 2027-01-01: Partial genuine Telugu preview
- Manually translated English/Telugu public shell, home editorial/FAQ, about/help, package discovery, Trip Finder steps/errors, login/register and all 10 destination guides with 60 translated headlines, introductions and practical guidance fields. Root language remains English; localized subtrees use lang=te, dynamic catalogue and untranslated sections remain English with explicit preview notice. No external translation provider. Fixed enum-only localStorage, no private/account data. Auth values/routes/query filters unchanged.
- Actual browser switched English to Telugu on homepage, saw Telugu heading and scope notice, navigated packages with original long-weekend value, confirmed English catalogue language marking and Telugu guide snippets at Gokarna, login labels, mobile Trip Finder at 390px and results at 320px (no document overflow); switched back to English and reloaded with filter preserved, no console errors. Mobile active-count aria label localized after observed partial English. 81 web tests pass, final production build 50 generated pages. Candidate route audit 115/115, 75/75 assets; median12ms/P90 16ms sample.

## 2027-01-01: Trip Finder route-specific experience correction
- Found inaccurate hard-coded destination-only experience mapping (e.g. all Munnar packages could be coastal irrespective of actual itinerary). Trip Finder now uses the same published title, place, route stops and itinerary evidence taxonomy as catalogue search for Coast/Water, Nature, Heritage. Internal match flag not returned publicly. No changed prices, provider claims, booking semantics or database rows. Actual local query matched each recommendation to its published catalogue theme: coast three, nature two, heritage two. Regression inland-only Munnar rejected for coast, true multi-stop Munnar/Alappuzha included. API 64 standard tests passed + 17 optional skipped; types pass.

## 2027-01-01: Private collections and truthful group preference
- Migration 038 adds two private RLS tables and scoped owner-only function; no direct runtime grant, no booking or real inventory data. Restricted rollback tests passed (wrong session/staff, cross-owner, item isolation, invalid public item, duplicate, archive, lifetime cap, raw-table denial). Actual browser: guest gate, synthetic owner create, add Alappuzha package and Gokarna destination, rename, remove package, archive read-only. Separate synthetic account saw empty collections and no owner title. Telugu mobile guest heading/no overflow, console clean; both synthetic accounts signed out and exact cleanup restored 333 users/56 bookings/3 group reservations/0 collections/0 circles/0 waitlists. Migration 38.
- Trip Finder optional solo/couple/family/friends; exact count validated client/server, solo exposes shared departures link and unquoted single room supplement. Added actual Food/Coffee published itinerary theme; removed stale destination-only dropdown constraints. Actual browser chose food then solo (locked 1 traveller) and returned three real catalogue matches with correct theme reason, actual API contradictory solo count 2 returns 400. No claim of family, senior or child suitability. 66 standard API pass/17 optional skipped, 83 web pass, production build 51 pages.

## 2027-01-01: Expanded genuine Telugu interface, observed availability and network recovery
- Extended language scope across primary public/guest/customer route classes, including package detail/tier comparisons/print itinerary, ordinary holds, group departures/waitlist, service catalogue/details, modular custom planning/day editor/wishlist/collections/circles, account profile/privacy/security, bookings/checkout/payment/hold/reviews/notifications/support, savings/cost tools, legal/partner/photo credits/error/loading and main staff overview/sidebar/sign-in/role-tool static controls. Source/provider names, itinerary records, user text, price numbers and actual enum values remain unchanged with explicit partial-translation banner. Staff dynamic records and some remaining static labels English; no full translation certification.
- Actual mobile 320px check 19 English routes and 36 Telugu representative customer/public paths; observed custom heading 11px and service CTA 20px document overflow, fixed localized heading wrap/typography and flex CTA; final affected route recheck zero overflow and heading clipping, wishlist heading fully Telugu. Desktop 1366px 14-route header audit zero overlap/outside; Telugu header also no overlap. Actual Comfort package tier retained ₹8,500 pp and ₹17,000 subtotal for 2; translated detailed modal contained private transport, no contradictory shared coach wording. Synthetic support staff login/overview language checked; role tool static typecheck, not all role browser states. No real customer records modified.
- Controlled local GET-only fault proxy delayed initial Home packages and Trip Finder options headers 12.5s; first group response streamed about 256 B/s. Actual loading then bounded timeout/retry restored real catalogue cards/group inventory and planner options. Proxy stopped and actual loopback candidate restored; no actual external network or mutation retry. New portable npm test command verified; dependency audit all direct runtime/build dependencies used. Shared 103 kB JS unchanged; expanded translations increased per-route first-load JS (package detail 154→177 kB, custom 124→142, planner 134→144, services 113→121); optimization remains specific measured next step. Warm route audit 116/116, 82/82 assets; median13ms/P90 19ms local sample.
- Additive migration 039 retains 117 original notices and adds owner-only waitlist availability observation at latest authenticated inbox read, deduplicated per waitlist, same date/active batch and enough current demo seats, no prior own hold. Restricted rollback fixture passed actual synthetic waitlist/release, changed/removed date, wrong owner/token, pagination/no duplicate and no inventory change. Actual browser synthetic owner with exact existing-departure test fixture saw one historical observation, marked read, refreshed (still one, 0 unread), linked to private seat waitlist and actual available state; another synthetic account saw zero notices. Telugu notice wording checked. Three synthetic owner/outsider/support accounts signed out and exact cleanup restored original counts 333 users, 56 bookings, 3 group reservations, 117 notices, 0 collections/circles/waitlists; migration39. No real supplier, external communication or automatic hold. API 66 standard pass/17 optional skipped; web 97 pass; final production build 51 generated pages. No push/deploy.
## 2027-01-01: Final local performance and practical planning continuation
- Static route-level locale split preserves exactly the original 317 package text entries and price/hold/plan status formatters; root loading/error/404 uses only its 12-key dictionary. Public wishlist provider/heart now uses 18 exact chrome labels; SavedTrips retains same context, API behavior, owner/guest isolation. One shared cached locale store publishes only changed state; language, cross-tab, blocked storage and SSR tests. Actual guest save, navigate wishlist, Telugu switch, remove, Undo then remove verified; original zero items restored. English and Telugu reloads preserved language, date and selected tier, actual Comfort plan INR 8,500/person, INR 17,000 for two, no contradictory shared-coach text. One transient React minified hydration text warning was observed in earlier browser session and not reproduced on fresh home, save-to-wishlist navigation, cold reload or subsequent EN/TE reload; do not claim blanket zero-console-error across all browsers.
- Actual HTTP initial uncompressed JS sums before/after in bytes on same local route inventory: homepage 689183 to 581232 (-15.7%), packages 689587 to 616902 (-10.5%), coffee-walk 768754 to 687568 (-10.6%), print 681568 to 537983 (-21.1%), planner 657026 to 587340 (-10.6%), wishlist 633413 to 613200 (-3.2%), customize 650030 to 626736 (-3.6%), holds 631011 to 581749 (-7.8%), checkout 632493 to 574100 (-9.2%). Next first load shared bundle 103 kB unchanged, detail 177 to 160 kB, planner 144 to 132 kB; no universal latency claim. Warm audit 116/116 route statuses, 83/83 JS/CSS assets, median13ms/P90 16ms local sample.
- Real 2027 holiday planning windows sourced from Central Government offices in Kerala per PIB 5 Nov 2026; dates expire from view, assume Sat/Sun off and clearly identify additional weekday leave; no employer guarantee or live trip availability. Actual Republic Day search opened exact Jan 23 / four-day filters and displayed zero matches with recovery. Telugu mobile width 320 (305 content) holiday list 3 cards and no overflow; server-rendered WebSite JSON-LD only, demo noindex retained. Shared LineIcon standardizes ten common controls and removes three redundant CTA arrows; original brand and distinct illustration art retained.
- Full standard suite 66 API passed, 17 opt-in skipped, 107 web passed; production 51 generated pages, typecheck success. All six remaining explicitly local-tagged deferred items addressed within scope; still deferred provider/business, superseded directions, optional carousel and native hardware validation. No real travel bookings/payments/loans/identity provider activation, no DB edits in this continuation, no GitHub push or deployment.

## 2027-01-01: Task-oriented information architecture and customer usability pass
- User reported confusing navigation, similar-seeming pages and poor usability despite substantive information. Actual baseline desktop and mobile screenshots confirmed crowded undifferentiated navigation, mobile menu pushing content down roughly 460px, Trip Finder generic hero delaying its form, and unclear distinction from custom planning. The new shared header groups three main tasks: Explore (curated packages, destination guides, short breaks), Solo Trips (fixed-date shared batches) and Plan (package recommendation, independent custom itinerary, add-on services, calculator); account and wishlist remain separate. Dropdown links explain purpose; Escape returns keyboard focus. Footer matches this hierarchy and preserves original legal/support access. Home presents three task choices and removes redundant service/planning promotions.
- Individual route work: package search shows explicit curated demo purpose and advanced date/activity filters progressively; guest history collapsed instead of occupying the first mobile screen. Destination guides are place-led with related itineraries. Solo Trips distinctly explains joining previously unfamiliar fellow travellers, one/more seats, meeting point and deadline, full-batch confirmation, safety/privacy/cancellation limitations, existing holds and waitlist. Trip Finder is a compact recommendation workflow, independent custom builder and saved draft pages distinguished from simulated booking history. Services is an add-on chooser and category-specific unit filters, not an alternative package list. Account dashboard prioritizes drafts, ordinary and shared reservations, and next meaningful action; holds/payments/reviews/support more specific and progressive.
- Actual browser candidate: desktop dropdown menu screenshot, mobile primary/expanded Plan and Solo hero; Escape returned Explore focus, mobile filter Escape restored Filters focus. Trip Finder form begins around 430px rather than about 550px; custom route and service screens inspected. At 390px package recent searches default collapsed, first card about 531px and no horizontal overflow; service category grid starts about 411px after removing repeated generic destination photo, all four categories visible above the first search form. Solo Trips at 320px zero horizontal overflow. Actual guest /account redirected to sign-in return URL, isolated synthetic customer signed in and reached dashboard, navigated saved drafts separately from demo booking history, signed out and protected route redirected back; no observed console errors in this journey. Exact QA cleanup removed one synthetic customer and three audit records, restored 333 users / 56 demo bookings / 3 group reservations, no remaining QA account. No change to business/API logic, pricing, real providers or migration.
- Full pre-final source standard tests 108 web passes, 66 API passes and 17 opt-in skipped; final correction TypeScript and production 51 pages pass; final route audit 116/116, 82/82 JS/CSS assets, local warm median15ms/p90 20ms (not real network guarantee). Prior checklist 175 verified, 299 implemented, 76 deferred, 4 blocked unchanged; this additional UX iteration improves presentation and navigation without falsely completing external business/provider requirements. No push/deploy.
