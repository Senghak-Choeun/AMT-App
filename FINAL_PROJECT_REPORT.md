# AMT Super App — Final Project Report

**Course:** CLD 376 001 — Cloud Native Development  
**Project:** AMT Super App  
**Report date:** December 2, 2026

## Project Summary

AMT Super App is a mobile app for students and members of an organization. People often need to use different places to read announcements, send requests, check notifications, and manage their account. This project bring some of these tasks into one app.

The app is made with React Native and connects to backend services. It has a home page, account screens, service pages, notifications, and settings. The app supports English and Khmer, so more users can use it in the language they prefer.

## Problem and Solution

Before this app, useful organization services and updates could be hard to find in one place. Users may need to contact an office or use different systems for common tasks. This can take more time and make it easy to miss updates.

AMT provides one mobile starting point for these services. Users can sign in, see event highlights, open a service list, send supported requests, and check notifications. The backend is divided into services, so different parts of the system can manage their own work.

## Completed Features

- **Account access:** Sign up and sign in screens connect to registration and login APIs.
- **Biometric sign-in:** Saved sign-in can use device fingerprint or face authentication when the device supports it.
- **Home and updates:** The home page shows event highlights, service tiles, and news cards. It can load current profile, event, and unread-notification data.
- **Requests:** Users can open the requests hub and use leave-request and scholarship-request screens.
- **Notifications:** Users can browse notifications, filter by unread or event type, filter by date, and mark items as read.
- **Profile and documents:** The profile area reads member information. The app also includes identity submission and protected document upload/download support.
- **Language and settings:** English and Khmer translations are available, with settings for account and notification choices.
- **Backend services:** The API includes support for accounts, requests, events, attendance, notifications, member profiles, and library services.

The service page shows several service tiles, but not every tile opens a finished mobile workflow yet. For example, the service grid currently disables tiles other than Requests. We should not describe those tiles as fully working user flows.

## Images and Screenshots

The project has real image files used as home-page content. They are shown below as examples of app media. They are **not screenshots of the app interface**.

![Student group photo used as home content](assets/images/home/IMG_3256.jpg)

*Figure 1. Student group photo bundled with the app for home content.*

![Community event photo used as home content](assets/images/home/IMG_3257.jpg)

*Figure 2. Community event photo bundled with the app for home content.*

No mobile interface screenshots were found in the project files. The web preview also stops with an Expo Notifications error because that native API is not available on web. For a submission that requires screen captures, please add screenshots from an Android or iOS device.

## Technical Implementation

The mobile app uses **Expo 58, React Native 0.88, TypeScript, Expo Router, NativeWind, and Zustand**. Axios is used for API requests. The route files are under `src/app`, reusable UI is in `src/components`, and API work is kept in `src/services`. This keeps the screens and service logic in separate places.

The backend has an API Gateway and eight domain services: registration, login, requests, events, attendance, notifications, members, and library. The services use Node.js/Express or Python/FastAPI. The gateway checks JSON Web Tokens before it forwards protected requests. Nginx is the public entry point and can balance traffic across gateway copies. MongoDB is used for stored data and is configured outside the local Compose stack.

The backend documents Docker Compose for local development and an EC2 deployment layout. The EC2 setup is marked as not yet verified, so this report does not claim that a live cloud deployment has been fully tested. The project docs also note some Swagger path limitations.

## Team Contributions

The current repository history shows contributions from **Senghak Choeun**, **Chay Vearak**, and **HUYDTB**.

- **Senghak Choeun:** Worked on settings, biometric sign-in, facilitate backend connection, profile and document flows, and notification setup.
- **Chay Vearak:** Implemented home dashboard, service page, request forms, and booking.
- **Tenghuy:** Contributed to authentication pages, event, and adjust screen UI.



## Conclusion

AMT Super App brings several organization services into a mobile app and connects them to a modular backend. The main account, request, home, profile, and notification flows are represented in the current code. Some service tiles and cloud deployment evidence still need more work, and real mobile screenshots should be added for the final course submission.
