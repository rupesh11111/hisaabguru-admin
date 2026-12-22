/**
 * The admin design system. Every page builds from these, so a change here (colour,
 * spacing, a table behaviour) reaches the whole panel. Colours come from the theme
 * tokens in `app/globals.css`; never hard-code a hex in a page.
 */
export { Avatar, Person } from './avatar';
export { Badge, type BadgeTone } from './badge';
export { Button } from './button';
export { Card, EmptyState, PageHeader, StatTile } from './card';
export { cn } from './cn';
export { ConfirmDialog, ErrorNote, Notice, ToastProvider, useToast } from './feedback';
export { Checkbox, Input, SearchInput, Select, Switch, Textarea } from './input';
export { DropdownMenu, FilterSelect, type MenuItem } from './menu';
export { Pagination } from './pagination';
export { SidePanel } from './side-panel';
export { PhotoViewer } from './photo-viewer';
export { Skeleton, Spinner } from './spinner';
export {
  DataTable,
  Table,
  Td,
  Th,
  type Column,
  type TableSelection,
} from './table';
export { Tabs, type TabItem } from './tabs';
