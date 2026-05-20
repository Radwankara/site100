# بنك الدم المصري — Egyptian Blood Bank

مشروع تخرج: منصة ويب لبنك الدم المصري تربط المتبرعين بالمستشفيات.

## Stack
- **Frontend**: Pure HTML + Tailwind CSS CDN + Font Awesome + Leaflet.js (map)
- **Backend**: localStorage (no server-side backend)
- **Server**: `serve` (npx) — static file server on port 5000

## Project Directory
All files live in the **root directory** (`/home/runner/workspace/`). The `مشروع التخرج/` subdirectory does not exist — all HTML/JS/CSS files are at the root.

## Pages
| Page | Description |
|------|-------------|
| `index.html` | الصفحة الرئيسية |
| `register.html` | تسجيل متبرع |
| `login.html` | دخول المستخدم |
| `user-dashboard.html` | لوحة تحكم المتبرع (pending only + donor/patient archives) |
| `user-reports.html` | تقارير المتبرع |
| `Patient_page.html` | نموذج طلب دم للمريض |
| `hospital-dashboard.html` | لوحة تحكم المستشفى (pending only + blood/patient/waiting archives) |
| `hospital-reports.html` | تقارير المستشفى |
| `admin-login.html` | دخول الأدمن |
| `admin-dashboard.html` | لوحة تحكم الأدمن (+ archive tab + map link) |
| `admin-reports.html` | تقارير الأدمن |
| `admin-map.html` | خريطة Leaflet لمواقع المتبرعين (NEW) |
| `search.html` | البحث عن متبرع |
| `terms.html` | شروط التبرع |
| `risks.html` | موانع التبرع |
| `benefits.html` | فوائد التبرع |
| `contact.html` | تواصل معنا |

## Key JS Files
| File | Responsibility |
|------|----------------|
| `js/main.js` | localStorage helpers, auth, blood requests, patients, inventory auto-increment on approve, `logActivity()` |
| `js/hospital.js` | Hospital logic, archive render functions, waiting list archive, admin archive |
| `js/register.js` | Donor registration — calls `saveDonor()` → `logActivity('donor',...)` |
| `js/search.js` | Hospital search and inventory display |

## Activity Logging (logActivity)
Triggered automatically whenever:
- Donor registers (`saveDonor()`) — type: `'donor'`, includes name, blood type, governorate
- Donor updates info (re-register) — type: `'donor'`, icon: `fa-user-pen`
- Patient request submitted (`savePatient()`) — type: `'patient'`, includes hospital name
- Blood request submitted — type: `'bloodRequest'`
- Blood request approved — type: `'blood_approved'`
- Patient request approved — type: `'patient_approved'`
- Questionnaire submitted — type: `'questionnaire'`

## Homepage Live Feed (index.html)
- `_indexLive()` IIFE reads from `bloodBank_activityLog` on DOMContentLoaded (+120ms delay)
- **Auto-refreshes every 5 seconds** if log length or donor count changes
- Shows last 6 activity entries + last 6 approved donors
- Stats (donors, approved requests, hospitals) are **dynamic** with animated counter

## localStorage Keys (DATA_KEYS in main.js)
- `bloodBank_donors` — registered donors (adminStatus: pending/approved)
- `bloodBank_hospitals` — approved hospitals
- `bloodBank_pendingHospitals` — hospitals awaiting approval
- `bloodBank_inventory` — blood inventory per hospital (auto-incremented on blood request approval)
- `bloodBank_bloodRequests` — donor blood requests (status: pending/approved/rejected/cancelled_approved_elsewhere)
- `bloodBank_patients` — patient blood transfer requests (status: pending/approved/rejected)
- `bloodBank_waitingList` — hospital waiting list (status: undefined=active / archived)
- `bloodBank_contactMessages` — contact form submissions
- `bloodBank_activityLog` — system activity feed

## Credentials
- **Admin**: email=`admin@bloodbank.eg`, password=`admin123`
- **Hospital login**: password=`hospital123` (shared for all seeded hospitals)

## Archive Logic
- **User dashboard**: shows only `pending` blood requests; approved/rejected go to donor archive. Same for patient requests.
- **Hospital dashboard**: `renderHospitalBloodRequests` shows only pending; `renderHospitalBloodRequestsArchive` shows approved/rejected. Patients and waiting list have separate archive sections.
- **Waiting list**: archive button sets `status='archived'`; `renderHospitalWaitingList` filters out archived.
- **Inventory auto-increment**: `updateBloodRequestStatus` in main.js increments `inv[hospitalId][bloodType]` when status → approved.
- **Admin archive tab**: calls `renderAdminArchive()` — shows all approved blood requests + patients.
- **Admin map**: `admin-map.html` uses Leaflet + OpenStreetMap, maps donor city to Egyptian city coords, red circle markers with blood-type color, filterable by blood type.

## Recent Additions (v3.1)
- **Name masking in activity feed**: donor names replaced with stars (أ★★★ م★★★) in homepage feed and recent donors list
- **Hospital tips box**: appears below emergency blood request card in hospital dashboard
- **User dashboard 4-col grid**: cards now display 4×4 (grid-cols-2 xl:grid-cols-4) instead of 2-col
- **Hospital photo upload**: click hospital logo icon in dashboard header to upload/change image (saved to localStorage)
- **Notification bell**: appears in user-dashboard navbar when logged in as donor; shows unread count badge; auto-refreshes every 5s; panel shows all notifications with read/unread state
- **Patient page hospital mode**: when hospital is logged in, page transforms to hospital-to-hospital blood transfer form with auto-filled hospital data (name, license, phone, email, current hospital)

## Workflow
```
Start application: npx --yes serve . -p 5000
```

## Blood Types
Standard: A+, A-, B+, B-, AB+, AB-, O+, O-
Special: RH Null (الدم الذهبي) — available only in Cairo hospitals

## Data Version
APP_VERSION = '2.0' in main.js — changing this clears all localStorage on next page load.
