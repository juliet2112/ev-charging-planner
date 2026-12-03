# EV Charging Planner

[Open the live application](https://ev-charging-planner-1-pns6.onrender.com)

Compare the UK electricity mix, find the cleanest time to charge an electric vehicle, and reserve a charging station. Select a station to see its availability, or open **My reservations** to review and cancel bookings.

## Run locally

Requirements: Java 21, Node.js with npm, and PostgreSQL. Docker is needed to run the backend integration tests.

1. Prepare an empty development database. Run `backend/sql/001_chargers.sql` followed by `backend/sql/002_reservations.sql` in your PostgreSQL client or the Neon SQL Editor.
2. From the repository root, start the Spring Boot backend with your database credentials:

   ```bash
   cd backend
   export SPRING_DATASOURCE_URL='jdbc:postgresql://YOUR_HOST/YOUR_DATABASE'
   export SPRING_DATASOURCE_USERNAME='YOUR_USER'
   export SPRING_DATASOURCE_PASSWORD='YOUR_PASSWORD'
   ./mvnw spring-boot:run
   ```

   For Neon, append `?sslmode=require` to the JDBC URL. Open [localhost:8080/api/chargers](http://localhost:8080/api/chargers) to check that the backend can read the sample stations.

3. In a second terminal, start the frontend from the repository root:

   ```bash
   cd frontend
   npm ci
   npm run dev
   ```

   Open the URL printed by Vite. The development server forwards `/api` requests to the local backend.

## Key design decisions

- **Booking conflicts are enforced in PostgreSQL.** An exclusion constraint prevents overlapping reservations for the same charger, including when two users submit requests at the same time. Time ranges use an exclusive end, so a booking ending at 11:00 leaves the charger available from 11:00. The API returns `409 Conflict` when a slot is already taken.
- **Charging recommendations use consecutive half-hour intervals.** A three-hour session requires six intervals. The backend compares complete windows across tomorrow and the following day. A window can cross midnight, but a gap in the forecast breaks it. Charger availability is checked separately, so users can also book a different time.
- **Booking times use absolute timestamps.** The backend stores reservation times as `Instant`, and the frontend displays them in `Europe/London`. This keeps the UK station schedule consistent for users opening the app from different time zones.
- **A browser-generated client ID identifies bookings.** This keeps the booking flow short and allows users to return to their reservations in the same browser without creating an account.

The React and TypeScript frontend and the Spring Boot API are deployed separately on Render. PostgreSQL is hosted on Neon. Forecast data comes from the [Carbon Intensity API](https://carbon-intensity.github.io/api-definitions/#get-generation-from-to).

## Tests and rationale

| Area | What I tested and why |
| --- | --- |
| Backend: reservations | Overlapping bookings must be rejected even if the UI showed the slot as available. Integration tests use PostgreSQL through Testcontainers to exercise the actual database constraint. |
| Backend: energy calculations | Daily averages and overnight windows are easy to calculate incorrectly while still producing plausible results. Fixed forecast data gives the tests an expected result that can be checked by hand. |
| Frontend: booking flow | Tests cover successful bookings, conflict messages, cancellation, and active and past reservations. The cancellation test caught a real bug where one deletion notified the parent component twice. |
| Frontend: calendar and forecast | Switching stations must show the correct occupied slots and exactly one calendar. An overnight recommendation must show both dates so the user knows when charging ends. |

Run `./mvnw verify` from `backend/` with Docker running. Run `npm test` from `frontend/` after `npm ci`. To check the frontend production build, run `npm run build`.

## Additional features

- **Interactive station map.** Select a charger by its location or use the station list.
- **Recommendation overlay.** A green outline marks the cleanest window in the three-day calendar, so users can compare it with occupied slots.
- **Reservation history.** Separate **Active** and **Past** tabs keep upcoming bookings easy to find and past sessions available for reference.
- **Light and dark themes.** The app remembers the selected theme between visits.
