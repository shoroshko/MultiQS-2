# MultiQS Project Website: Specification

Website for the European scientific project **MultiQS** (Super-resolved multi-parameter quantum sensing with arrays of diamond nanoneedles), in the area of quantum optics.

Items marked **[Proposed]** are the assistant's suggestions and were not explicitly decided. Please confirm or change them.

## 1. Goals and scope

- A one-page website presenting the project: objectives, partners, publications and contact information.
- Works well on mobile devices (mobile-first, responsive).
- One admin can edit the publications; all other visitors have read-only access.
- Source material for text and inspiration: `POSTER_MultiQS_ver3.pdf` (customer poster).

**Non-goals:** user registration, multiple admins, a database, comments, search, multi-language support.

## 2. Technology and hosting

- **Hosting:** university web server (no further details known yet). It must be confirmed with the university IT that **.net is available** and that .net can **write to the `publications/` folder**.
- **Front end:** plain HTML, CSS and JavaScript, with no build step.
- **Back end:**  .net  for admin login, session handling and saving publication edits.
- **Storage:** files only, with no database. Publications are stored as files in the project folder `publications/`.
- **Map:** inline SVG, with no external map service or API key.


## 3. Page layout (single page)

### 3.1 Header
- Two logos: `logo-Quantera.png` (Quantera) on the left and `logo-MultiQS.png` (MultiQS) on the right.
- Both logos need meaningful `alt` text.
-Text in Header take from POSTER_MultiQS_ver3.pdf "Supper-resolved multi-parameter quantum sensing with arrays of diamond nanoneedlesMultiQS"

### 3.2 Menu
- Items: **Objectives**, **Partners**, **Publications**, **Contact information**.
- Every item scrolls smoothly to its section on the same page.
- On mobile, the menu collapses into a button (hamburger).

### 3.3 Section: Objectives (Homepage)
- Header, then subheader, then a picture on the left with the text wrapping around it from the right.
- Picture: take from mockup.
- Text comes from the poster: the project description, and objectives O1–O4.
- see design in mockup provided

### 3.4 Section: Partners
- At the left, a geographic map with the highlighted countries **Finland, Germany, Lithuania, Czechia**. 
- Right the map, a list of partners. Each partner has a 
-logo and a short text link to the University(find logo in root img folder- file name starts from 'partner-logo...'), 
- the name of the representative and a photo (find photo in root img folder. fils start from 'photo..')
**financing organisation name and grant number**.

-  grant number is placeholder text for now (for example "Grant No. 000000"), to be replaced with real data later.
- There is no EU funding acknowledgment in the page footer for now. The footer only holds the "Legal notice and privacy", "Cookie settings" and "Admin" links.
- Partners and principal investigators from the poster:
  
  - Fedor Jelezko, project coordinator (Germany, Ulm)
  - Polina Kuzhir, Principal investigator (Finland)
  - Vidmantas Gulbinas, Principal investigator (Lithuania)
  - Petr Cigler, Principal investigator (Czechia)
  
  Institution names and links :
  
  UULM https://www.uni-ulm.de/
  UEF https://www.uef.fi/en
  FTMC https://www.ftmc.lt/en/
  UOCHB https://www.uochb.cz/en

### 3.5 Section: Publications
- A list of scientific articles. Each item has a **picture, title and summary**.
- Initial articles:
  - https://advanced.onlinelibrary.wiley.com/doi/10.1002/adfm.202520907
  - https://www.science.org/doi/10.1126/sciadv.adq6836
  - https://link.aps.org/doi/10.1103/t48h-6hcf
- Each title links to the article's URL.
- The poster lists 5 publications. Two more (J. Mater. Chem. C 12, 11995 (2024); Adv. Opt. Mater. 10, 2200631 (2022)) may be added once their links are available.
- Article pictures are placeholders until supplied.

### 3.6 Section: Contact information
- Project coordinator details from the poster: Fedor Jelezko, fedor.jelezko@uni-ulm.de, +49 7315023750, Albert-Einstein-Allee 11, 89081 Ulm, Germany.
- The footer contains three links: "Legal notice and privacy", "Cookie settings" and a discreet "Admin" link to `/admin`.

### 3.7 Page: Legal notice and privacy
- A separate page linked from the footer and from the cookie banner, in the same look as the site and with the same accessibility rules.
- It has a legal notice part and a privacy part (data processed, cookies, GDPR rights, contact).
- The text is placeholder wording for now, including the responsible person or organisation and the contact details, to be replaced with the real wording from the university.

## 4. Publications storage

- All publications are stored as files in the project folder `publications/`.
- One folder per publication, containing a small data files (title, summary, article URL, order) and an image file.
- The public page reads the publications from these files.
- Saving an edit overwrites the files.
- Uploaded images are limited to JPG, PNG and WebP, with a maximum file size.

## 5. Admin editing and permissions

- Login page at route **`/admin`**.
- **Only 2 users, with  email addresses s.horoshko@gmail.com and dmitri.horoshko@gmail.com,** can log in and has edit permissions.
- Authentication: the admin signs in with that email and a password.
  - The email and a password hash are kept in a server-side configuration file outside the public web root. The password is never stored in plain text.
  - There is no sign-up and no "forgot password" email. The password is changed by editing the config.
- Once logged in, the admin can edit the **picture, title and summary** of each publication directly on the publications section.
- All other users are read-only. They see no edit controls, and the server rejects any save request without a valid admin session.
- Security basics:
  - session cookie with `HttpOnly`, `Secure` and `SameSite` flags
  - CSRF token on every save
  - limits on repeated failed logins
  - input sanitised and output escaped
  - logout button
  - the `publications/` folder cannot execute scripts
  
## 6. Cookies and consent

- The site shows a **cookie consent banner** on the first visit, asking permission to save cookies, with **Accept** and **Decline** buttons and a link to a short cookie policy.
- The choice is remembered, and the visitor can change it later  a "Cookie settings" link in the footer).
- Cookie categories:
  - **Strictly necessary:** the admin session cookie, and the cookie that stores the consent choice. These are set only for login or as needed, and they do not require consent.
  - **Optional (analytics and similar):** none for now. If any are added later, they must stay off until the visitor accepts.
- A short cookie policy page or panel lists which cookies are used and why. The site is expected to comply with the EU GDPR and ePrivacy rules, since it is a European project.

## 7. Web accessibility

Target: **WCAG 2.1 level AA**, kept simple.

- Semantic HTML (`header`, `nav`, `main`, `section`, `footer`, correct heading order) and `lang="en"` on the page.
- A **"Skip to content"** link as the first focusable element.
- Full **keyboard navigation**, with a clearly visible focus indicator.
- `alt` text on all meaningful images, and empty `alt` on decorative ones. The placeholders also get alt text.
- **Colour contrast** of at least 4.5:1 for normal text.
- **Text-size controls** (A− / A / A+) and a **high-contrast toggle** in the header or a small toolbar. **[Proposed]** The choice is remembered, and storing it counts as a functional cookie or local storage.
- Text can be zoomed to 200% without loss of content or horizontal scrolling.
- Respect `prefers-reduced-motion`, so smooth scrolling and animations are disabled for users who ask for that.
- The **map has a text alternative**: a list of the highlighted countries, with `role="img"` and an `aria-label`.
- The mobile menu button has ARIA attributes (`aria-expanded`, `aria-controls`) and works with the keyboard.
- Forms (admin login and edit) have visible labels, clear error messages and logical tab order.
- Touch targets are at least 44×44 px.

## 8. Placeholders (assets still to be supplied)

- Picture in the Objectives section

- Publication pictures

- grant numbers for each partner
- The two extra publications' links

## 9. Open questions

1. Does the university server support PHP, and can it write to the `publications/` folder? (Ask the university IT.)
5. Domain name and HTTPS: provided by the university?
