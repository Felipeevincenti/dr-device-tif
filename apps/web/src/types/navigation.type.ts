export type NavSection =
  | 'General'
  | 'Cliente'
  | 'Técnico'
  | 'Supervisión'
  | 'Administración';

export interface NavItem {
  href: string;
  label: string;
  section: NavSection;
}
