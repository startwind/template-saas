---
name: frontend
description: Build or modify this template's React frontend using its Atomic Design structure.
---

# Frontend

Use Atomic Design for frontend work in `frontend/src`:

- `atoms/`: small UI primitives such as buttons, inputs and notices.
- `molecules/`: cohesive combinations of atoms, such as a labelled form field.
- `organisms/`: substantial interface sections composed from smaller components.
- `templates/`: reusable page layouts without page-specific data or state.
- `pages/`: concrete screens that connect layouts and organisms to application state and behavior.
- `services/`: API access and other non-visual integration code.

Compose from smaller to larger layers; keep page-specific state and API orchestration in pages or dedicated hooks, and keep reusable UI independent of backend details. Place a component according to its responsibility, not its size alone. Avoid creating abstractions or components without a clear purpose. Preserve semantic HTML, accessible labels and feedback, responsive behavior, and existing functionality. Follow the existing styling conventions and run `npm run build` in `frontend` after changes.
