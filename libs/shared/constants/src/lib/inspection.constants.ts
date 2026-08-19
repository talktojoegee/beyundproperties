export type InspectionNavItem = {
  id: string;
  label: string;
  href: string;
};

/** Inspections sub-menu (nested under Properties → Inspections). */
export const INSPECTION_NAV_OPERATIONS: InspectionNavItem[] = [
  {
    id: 'inspection-overview',
    label: 'Property Inspections',
    href: '/inspection',
  },
  { id: 'inspection-units', label: 'Unit Inspections', href: '/inspection/units' },
  {
    id: 'inspection-checklists',
    label: 'Inspection Checklists',
    href: '/inspection/checklists',
  },
  {
    id: 'inspection-reports',
    label: 'Inspection Reports',
    href: '/inspection/reports',
  },
  {
    id: 'inspection-photos',
    label: 'Photo Evidence',
    href: '/inspection/photos',
  },
  {
    id: 'inspection-defects',
    label: 'Defect Tracking',
    href: '/inspection/defects',
  },
];
