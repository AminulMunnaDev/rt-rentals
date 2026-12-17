# Frontend Structure

```
src/
  app/
    [locale]/
      (public)/   page.tsx, cars/, cars/[id]/, terms/
      (auth)/     login/
      (customer)/ checkout/[bookingId]/, bookings/, bookings/[id]/, payment-result/
      (admin)/admin/ page.tsx, bookings/, cars/, routes/, drivers/, documents/, payments/
    api/          (see BACKEND_STRUCTURE.md)
  components/
    ui/ search/ cars/ booking/ admin/ layout/
  i18n/           routing.ts, request.ts
  messages/       en.json, bn.json
```

## Rules
- Server Components by default; client components only for forms and interaction.
- All UI text comes from `messages/`. Database names are stored as `{ en, bn }`.
- Validate forms with Zod, sharing schemas with the server.
- Every list has loading, empty and error states.
- The server calculates prices; the UI only displays them.

## Design
- Primary `#FF5A36`, secondary `#0F9D8A`, accent `#FFC532`, text `#1B1F2A`, background `#FFFDF8`
- Check text contrast; use dark text on the yellow.
- Font: Hind Siliguri (supports Bangla and Latin)
- Design for 360px width first. Large tap targets, sticky "Book" button on car details.
