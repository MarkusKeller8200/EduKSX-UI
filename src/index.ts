export { TOKENS, CONTRAST_PAIRS, BUILTIN_THEMES, CONTRAST_MODE } from './generated/tokens';
export { luminance, contrastRatio, checkTheme, defaultColors, KNOWN_TOKENS } from './contrast';
export type { Mode, ThemeColors, ContrastFinding } from './contrast';
export { BrandWordmark } from './components/brand-wordmark';
export type { BrandKey, BrandWordmarkProps } from './components/brand-wordmark';
export { EduksxIcon, EDUKSX_ICON_NAMES } from './components/eduksx-icon';
export type { EduksxIconProps, EduksxIconVariant } from './components/eduksx-icon';
export { eduksxIcons } from './components/eduksx-icons.data';
export type { EduksxIconName } from './components/eduksx-icons.data';
export { EDUKSX_ICON_BUNDLES, EDUKSX_ICON_VORRAT, bundlesOfIcon } from './components/eduksx-icon-bundles';
export type { EduksxIconBundle, EduksxIconBundleName } from './components/eduksx-icon-bundles';
export { ModuleSwitcher, moduleLinks, MODULE_SWITCHER_LABELS } from './components/module-switcher';
export type { ModuleLink, ModuleSwitcherProps, MeModulesResponse } from './components/module-switcher';
export { AppHeader } from './components/app-header';
export type { AppHeaderProps, CloseMobileMenu, MobileMenuContent } from './components/app-header';
export { AppFooter, footerLinks, FOOTER_LABELS } from './components/app-footer';
export type { AppFooterProps, FooterLink, FooterLinksInput } from './components/app-footer';
export { HistoryList, ACTION_LABELS } from './components/history-list';
export type { HistoryEntry, HistoryListProps } from './components/history-list';
export { formatDateTime } from './lib/format';
export { formatSchoolYear, schoolYearOf, parseSchoolYear, SCHOOL_YEAR_CUTOFF_DEFAULT } from './lib/school-year';
export type { SchoolYearStyle, SchoolYearCutoff } from './lib/school-year';
export { cn } from './lib/cn';
// Grundbausteine (#27, docs/KONZEPT-BAUSTEINE.md)
export { Button, IconButton, buttonClasses, BUTTON_VARIANTS, BUTTON_SIZES, TOGGLE_GROUP_CLASSES } from './components/button';
export type { ButtonProps, IconButtonProps, ButtonVariant, ButtonSize } from './components/button';
export { Tooltip } from './components/tooltip';
export type { TooltipProps } from './components/tooltip';
export { Field, FieldRow, Label, FieldHint, FieldError, Input, Textarea, NativeSelect, Checkbox, FieldGroup, SettingRow, FIELD_CONTROL_CLASSES } from './components/field';
export type { FieldProps, FieldRowProps, LabelProps, InputProps, TextareaProps, NativeSelectProps, CheckboxProps, FieldGroupProps, SettingRowProps } from './components/field';
export { Table, TableCaption, TableHeader, TableBody, TableFooter, TableRow, TableHead, TableCell, TableEmpty } from './components/table';
export type { TableProps, TableRowProps, TableHeadProps, TableCellProps, SortDirection } from './components/table';
export { Dialog, AlertDialog } from './components/dialog';
export type { DialogProps, AlertDialogProps } from './components/dialog';
export { Alert, ALERT_LABELS } from './components/alert';
export { StatCount, StatCountLegend, STAT_THRESHOLD_DEFAULT } from './components/stat-count';
export type { StatValue, StatCountProps, StatCountLegendProps } from './components/stat-count';
export type { AlertProps, AlertVariant } from './components/alert';
export { ColorSchemeToggle, useColorScheme, resolveDark, COLOR_SCHEMES, COLOR_SCHEME_LABELS, COLOR_SCHEME_STORAGE_KEY, colorSchemeInitScript } from './components/color-scheme-toggle';
export type { ColorScheme, ColorSchemeToggleProps } from './components/color-scheme-toggle';
export { ContrastToggle, useContrast, CONTRAST_STORAGE_KEY } from './components/contrast-toggle';
export type { ContrastToggleProps } from './components/contrast-toggle';
export { ViewWidthToggle, FullscreenButton, useViewWidth, VIEW_WIDTHS, VIEW_WIDTH_LABELS, VIEW_WIDTH_CLASSES, VIEW_WIDTH_STORAGE_KEY, viewWidthClass, limitViewWidth, PAGE_KINDS, PAGE_KIND_LABELS, PAGE_KIND_MAX_WIDTH, useViewAlign, resolveViewAlign, viewAlignClass, VIEW_ALIGNS, VIEW_ALIGN_LABELS, VIEW_ALIGN_STORAGE_KEY, VIEW_ALIGN_EVENT, ViewAlignToggle, useViewAlignInHeader, VIEW_ALIGN_HEADER_STORAGE_KEY } from './components/view-width-toggle';
export type { ViewWidth, PageKind, ViewAlign, ViewAlignToggleProps, ViewWidthToggleProps, FullscreenButtonProps } from './components/view-width-toggle';
export {
    AppearanceButton,
    AppearanceDialog,
    useAppearance,
    readAppearance,
    applyAppearance,
    APPEARANCE_DEFAULTS,
    APPEARANCE_THEMES,
    APPEARANCE_EVENT,
    DENSITIES,
    DENSITY_LABELS,
    APPEARANCE_STYLES,
    MODULE_SYMBOLS_LABELS,
    THEME_STORAGE_KEY,
    STYLE_STORAGE_KEY,
    MODULE_SYMBOLS_STORAGE_KEY,
    DENSITY_STORAGE_KEY,
    MOTION_STORAGE_KEY,
    TRANSPARENCY_STORAGE_KEY,
} from './components/appearance';
export type { Appearance, AppearanceButtonProps, AppearanceDefaults, AppearanceDialogProps, Density, StilOption, ThemeOption } from './components/appearance';
export { MODULE_SYMBOLS, STILE } from './lib/stil';
export type { ModuleSymbols, Stil } from './lib/stil';
export {
    CommandPalette,
    CommandPaletteButton,
    useCommandPaletteShortcut,
    filterCommands,
    APPEARANCE_COMMAND,
    APPEARANCE_OPEN_EVENT,
    COMMAND_PALETTE_EVENT,
} from './components/command-palette';
export type { CommandItem, CommandPaletteProps, CommandPaletteButtonProps } from './components/command-palette';
export { Tile, TileGrid, Dock } from './components/tile';
export type { TileProps, DockAction } from './components/tile';
export { ProgressRing, TrendLine } from './components/cockpit';
export type { ProgressRingProps, TrendLineProps } from './components/cockpit';
export { Workspace, useDesk, workspaceAvailable, arrangeWindows, DESK_MEDIA_QUERY, WORKSPACE_VIEWS, WORKSPACE_MIN_WIDTH, WORKSPACE_MIN_HEIGHT } from './components/workspace';
export type { WorkspaceProps, WorkspaceWindow } from './components/workspace';
// Test-UI für Core (#129): E-Mail-Versand (Core #85, #88–#92)
export { MailConnections, mailInputOf } from './components/mail-connections';
export type { MailConnectionsProps } from './components/mail-connections';
// `createCoreMailClient` kennt das Backend von Core und gehört zu `@eduksx/ui/core` (#224). Hier bleibt es noch ein
// Release lang als veraltet (@deprecated in core-mail-veraltet.ts), Entfernen frühestens im Release danach.
export { createCoreMailClient } from './lib/core-mail-veraltet';
export { MailProblem, MAIL_PROVIDER_LABELS, MAIL_ENCRYPTION_LABELS, MAIL_SECRET_LABELS } from './lib/core-mail';
export type {
    MailClient,
    MailConnection,
    MailConnectionInput,
    MailOverview,
    MailPreset,
    MailProvider,
    MailEncryption,
    MailSecret,
    CoreMailClientOptions,
} from './lib/core-mail';
// Rückmeldung (#139, Bausteine aus dem INTRANET, KONZEPT-BAUSTEINE 2.12–2.16)
export { Banner, BANNER_LABELS } from './components/banner';
export type { BannerProps, BannerVariant } from './components/banner';
export { Spinner, Skeleton, SkeletonText } from './components/loading';
export type { SpinnerProps } from './components/loading';
export { Popover } from './components/popover';
export type { PopoverProps } from './components/popover';
export { HoverCard } from './components/hover-card';
export type { HoverCardProps } from './components/hover-card';
export { ToastProvider, useToast, TOAST_DURATION_DEFAULT } from './components/toast';
export type { ToastInput, ToastVariant } from './components/toast';
// Neue Version (#162, KONZEPT-BAUSTEINE 2.48)
export { NewVersionBanner, NewVersionNotice, useNewVersion, fetchAppVersion, isNewVersion, versionKey, NEW_VERSION_LABELS, NEW_VERSION_INTERVAL_DEFAULT, NEW_VERSION_STORAGE_KEY } from './components/new-version';
export type { AppVersion, NewVersionBannerProps, NewVersionNoticeProps, UseNewVersionOptions } from './components/new-version';
// Navigation & Aufbau aus dem INTRANET (#136, KONZEPT-BAUSTEINE 2.17–2.24)
export { DropdownMenu, MoreMenu, ContextMenu, Breadcrumbs, NavMenu, orderMenuItems, LONG_PRESS_MS } from './components/menu';
export type { MenuItem, DropdownMenuProps, ContextMenuProps, BreadcrumbItem, BreadcrumbsProps, NavMenuProps } from './components/menu';
export {
    SideNav,
    SideNavHeader,
    SideNavVersion,
    SideNavLanguage,
    SideNavUser,
    SidebarLayout,
    SidebarTrigger,
    useSidebar,
    useSidebarOverlay,
    useSidebarOverlaySetting,
    sidebarOverlaySetting,
    setSidebarOverlay,
    clampNavWidth,
    swipeDirection,
    SIDEBAR_OVERLAY_LABELS,
    NAV_STORAGE_PREFIX,
    NAV_WIDTH,
    NAV_WIDTH_KEY,
    NAV_COLLAPSED_KEY,
    NAV_OVERLAY_KEY,
    NAV_OVERLAY_BREAKPOINT,
} from './components/side-nav';
export type {
    NavLink,
    NavGroup,
    SideNavProps,
    SideNavVariant,
    SideNavHeaderProps,
    SideNavVersionProps,
    SideNavLanguageOption,
    SideNavLanguageProps,
    SideNavUserProps,
    SidebarLayoutProps,
    SidebarContextValue,
    SidebarOverlay,
} from './components/side-nav';
export { Sheet } from './components/sheet';
export type { SheetProps, SheetSide } from './components/sheet';
export { Tabs } from './components/tabs';
export type { TabItem, TabsProps } from './components/tabs';
export { Pagination, pageRange } from './components/pagination';
export type { PaginationProps } from './components/pagination';
export { Stepper, stepState } from './components/stepper';
export type { StepItem, StepState, StepperProps } from './components/stepper';
export { ToggleGroup, Toggle, Collapsible } from './components/toggle';
export type { ToggleOption, ToggleGroupProps, ToggleProps, CollapsibleProps } from './components/toggle';
export { SplitView, clampSize } from './components/split-view';
export type { SplitViewProps } from './components/split-view';
// Eingabe aus dem INTRANET (#137, KONZEPT-BAUSTEINE 2.25–2.35)
export { ButtonGroup } from './components/button-group';
export type { ButtonGroupProps } from './components/button-group';
export { InputGroup, SearchField, CopyField } from './components/input-group';
export type { InputGroupProps, SearchFieldProps } from './components/input-group';
export { RadioGroup } from './components/radio-group';
export type { RadioGroupProps, RadioOption } from './components/radio-group';
export { Switch } from './components/switch';
export type { SwitchProps } from './components/switch';
export { Combobox, MultiSelect, normalizeSearch, filterOptions } from './components/combobox';
export type { ComboboxOption, ComboboxProps, MultiSelectProps } from './components/combobox';
export type { OptionSearch } from './lib/option-search';
export { DatePicker, parseDate, formatDate } from './components/date-picker';
export type { DatePickerProps } from './components/date-picker';
export { FileDrop, Attachment, checkFiles, acceptsFile, formatBytes } from './components/file-upload';
export type { FileDropProps, AttachmentProps, FileCheck } from './components/file-upload';
export { Slider } from './components/slider';
export type { SliderProps } from './components/slider';
export { SortableList, AssignBoard, moveItem } from './components/sortable';
export type { SortableItem, SortableListProps, BoardColumn, BoardItem, AssignBoardProps } from './components/sortable';
export { Questionnaire, isAnswered, answerText } from './components/questionnaire';
export type { Question, Answers, QuestionnaireProps } from './components/questionnaire';
// Daten anzeigen aus dem INTRANET (#138, KONZEPT-BAUSTEINE 2.4a, 2.36–2.46)
export { DataTable, filterRows, sortRows, nextSort, matchesFilter, toCsv, cellText, orderColumns } from './components/data-table';
export { applyConditions, matchesCondition, dateRange, parseTsv, toTsv, parseCell, plainText, FILTER_OPS, FILTER_OP_LABELS } from './components/data-table-tools';
export type { FilterCondition, FilterLogic, FilterOp } from './components/data-table-tools';
export type { DataColumn, DataColumnType, DataRow, DataView, SortRule, DataTableGroup, DataTableProps, DataTableQuery, DataTableServer } from './components/data-table';
export { Heading, Lead, Text, Blockquote, InlineCode, Kbd, KbdGroup, Separator, Prose } from './components/typography';
export { Item, ItemList, ItemGroup } from './components/item';
export type { ItemProps } from './components/item';
export { PageHeader, Card, CardHeader, CardContent, CardFooter, Metric, EmptyState, formatChange } from './components/card';
export type { MetricProps, MetricTone, PageHeaderProps } from './components/card';
export { StageBadge, versionWithStage } from './components/badge';
export type { ReleaseStage } from './components/badge';
export { Badge, PendingBadge, ValueBadge, CountBadge, Avatar, AvatarGroup, initials, countText, VALUE_COLORS, VALUE_COLOR_CLASSES } from './components/badge';
export type { BadgeProps, BadgeVariant, ValueBadgeProps, ValueColor } from './components/badge';
export { Accordion, toggleOpen } from './components/accordion';
export type { AccordionItem, AccordionProps } from './components/accordion';
export { Progress, MeterBar, percentOf } from './components/progress';
export type { ProgressProps } from './components/progress';
export { BarChart, LineChart, DonutChart, CHART_COLORS, formatNumber, sharePercents } from './components/charts';
export type { BarChartProps, BarDatum, DonutChartProps, DonutDatum, LineSeries } from './components/charts';
export { Timeline, sortTimeline, formatTimelineDate } from './components/timeline';
export type { TimelineEntry, TimelineTone } from './components/timeline';
export { ScrollArea } from './components/scroll-area';
export { CodeBlock, copyText, diffKind } from './components/code-block';
export type { CodeVariant } from './components/code-block';
export { Term, TermText, GlossaryProvider, findTerms, splitTerms, useTermHighlight, readTermHighlight, writeTermHighlight, TERM_STORAGE_KEY } from './components/term';
export type { TermEntry } from './components/term';
// Druck (#143, KONZEPT-TOKENS §5b)
export { PrintHeader, printDate } from './components/print';
export { Wizard } from './components/wizard';
export type { WizardStep, WizardProps } from './components/wizard';
export { ErrorSummary, FormActions, useUnsavedChanges } from './components/form-page';
export type { FormError, ErrorSummaryProps, FormActionsProps } from './components/form-page';
export { ColumnMapping, guessMapping, missingTargets, parseCsv } from './components/column-mapping';
export type { ImportTarget, ColumnMap, ColumnMappingProps } from './components/column-mapping';
export { AuthLayout, LoginForm } from './components/auth';
export type { AuthLayoutProps, LoginFormProps, LoginProvider, LoginValues } from './components/auth';
// Planner (#150–#153, KONZEPT-BAUSTEINE 2.53–2.56)
export {
    MONTHS_DE, WEEKDAYS_DE, WEEKDAYS_SHORT_DE, todayIso, isoDate, dateParts, addDays, addMonths, weekday, startOfWeek, daysBetween, isoWeek, isWeekend, eachDay, monthWeeks,
    formatDayShort, formatDayLong, minutesOf, timeOf, formatTimeRange, marksOn, toRRule, parseRRule, describeRecurrence, expandRecurrence,
} from './lib/calendar';
export type { IsoDate, DayMark, Recurrence, RecurrenceFreq } from './lib/calendar';
export { CalendarView, MiniCalendar, Agenda, CalendarLegend, occurrencesBetween, CALENDAR_VIEW_LABELS } from './components/calendar';
export type { CalendarEvent, CalendarOccurrence, CalendarViewMode, CalendarViewProps, MiniCalendarProps, AgendaProps } from './components/calendar';
export { EventCard, EventEditor, RecurrenceEditor, SlotPicker, Availability, commonFreeSlots, validateEvent } from './components/event-editor';
export type { EventCardProps, EventEditorProps, RecurrenceEditorProps, TimeSlot, SlotPickerProps, BusyBlock, AvailabilityRow, AvailabilityProps } from './components/event-editor';
export { PlannerTimeline, ResourcePlan, brokenDependencies, resourceLoad, TIMELINE_ZOOM_DAYS, RESOURCE_KIND_LABELS } from './components/planner-timeline';
export type { TimelineLane, TimelineItem, TimelineZoom, PlannerTimelineProps, Resource, ResourceBooking, ResourcePlanProps } from './components/planner-timeline';
export { Timetable, timetableFor, timetableKeys, timetableConflicts, TIMETABLE_VIEW_LABELS } from './components/timetable';
export type { TimetablePeriod, TimetableEntry, TimetableView, TimetableProps } from './components/timetable';
// KI (#154–#156, KONZEPT-BAUSTEINE 2.57–2.59)
export { ChatThread, ChatMessage, ChatComposer, ChatResponseActions, useStreamedText, aiMenuItems, RATING_REASONS } from './components/ai-chat';
export type { ChatRole, ChatThreadProps, ChatMessageProps, ChatComposerProps, ChatResponseActionsProps, ResponseRating } from './components/ai-chat';
export { SourceList, Citation, AiTrace, AiDiff, diffWords } from './components/ai-trace';
export type { AiSource, SourceListProps, AiTraceStep, DiffPart, AiDiffProps } from './components/ai-trace';
export { ProcessingBadge, AnonymizationPreview, AiApproval, AiLabel, pseudonymize, restorePseudonyms } from './components/ai-privacy';
export type { ProcessingLocation, ProcessingBadgeProps, PseudonymKind, PseudonymTerm, Replacement, AnonymizationPreviewProps, AiApprovalState, AiApprovalProps, AiLabelProps } from './components/ai-privacy';
// Fachbausteine aus den Prototypen und Rest INTRANET (#183–#187, DS32)
export { LegalRef, LawViewer, legalAnchor } from './components/legal';
export type { LegalRefProps, LawParagraph, LawSection, LawViewerProps } from './components/legal';
export { CheckResults, canRelease } from './components/check-results';
export type { CheckLevel, CheckResult, CheckResultsProps } from './components/check-results';
export { ApprovalFlow, stageState } from './components/approval-flow';
export type { ApprovalState, ApprovalPerson, ApprovalStage, ApprovalFlowProps } from './components/approval-flow';
export { TaskInbox, NotificationBell } from './components/task-inbox';
export type { TaskKind, InboxTask, TaskInboxProps, AppNotification, NotificationBellProps } from './components/task-inbox';
export { TargetActual, formatHours } from './components/target-actual';
export type { TargetActualProps } from './components/target-actual';
export { ResponsibilityMatrix, DEFAULT_RESPONSIBILITY_CODES } from './components/responsibility-matrix';
export type { ResponsibilityCode, ResponsibilityMatrixProps } from './components/responsibility-matrix';
export { FolderTree, FileList, formatFileSize } from './components/file-browser';
export type { FolderNode, FolderTreeProps, FileEntry, FileListProps } from './components/file-browser';
export { SyncStatus, InstallAppButton, syncText } from './components/sync-status';
export type { SyncState, SyncStatusProps, InstallAppButtonProps } from './components/sync-status';
export { Markdown } from './components/markdown';
export type { MarkdownProps } from './components/markdown';
export { DeleteButton } from './components/delete-button';
export type { DeleteButtonProps } from './components/delete-button';
export { FitLabel } from './components/fit-label';
export type { FitLabelProps } from './components/fit-label';
export { ApiEndpoint } from './components/api-endpoint';
export type { HttpMethod, ApiParameter, ApiEndpointProps } from './components/api-endpoint';
export { Sitemap, SITEMAP_LABELS } from './components/sitemap';
export type { SitemapProps, SitemapLabels, SitemapLinkComponent } from './components/sitemap';
export { buildSitemap, countSitemap, filterSitemap, hasPlaceholder, sitemapSearchText } from './lib/sitemap';
export type { SitemapEntry, SitemapReach, SitemapPage, SitemapNode, SitemapSection, SitemapFilter } from './lib/sitemap';
