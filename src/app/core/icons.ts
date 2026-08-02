import { CircleUserRound, LayoutDashboard, ListChecks, LogOut } from 'lucide-angular';

/**
 * Central registry of Lucide icons used anywhere in the app. `LucideAngularModule`
 * itself (imported per-component for the `<i-lucide>` selector) resolves icon `name`s
 * against whatever was registered here, so every icon the app renders must be added to
 * this list once.
 */
export const APP_ICONS = { CircleUserRound, LayoutDashboard, ListChecks, LogOut };
