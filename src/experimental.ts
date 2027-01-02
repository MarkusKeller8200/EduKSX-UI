/**
 * Experimenteller Einstieg `@eduksx/ui/experimental` (#222): Bausteine, die noch in keinem Modul im Einsatz sind oder
 * deren Eigenschaften sich noch ändern. Sie dürfen sich in jedem Release ändern oder entfallen. Ein Baustein wechselt
 * in den stabilen Einstieg (`src/index.ts`), sobald ihn ein Modul produktiv nutzt; ab dann schützt ihn
 * `scripts/schnittstelle.mjs` vor dem Entfernen.
 */
// Rechteübersicht der Person (#262, KONZEPT-BAUSTEINE 2.73)
export { RightsOverview, RIGHTS_OVERVIEW_LABELS } from './components/rights-overview';
export type { RightsOverviewData, RightsOverviewProps, RightsOverviewLabels, RoleOrigin, InactiveRoleReason, AssigningOffice } from './components/rights-overview';
// Rollen im Modul vergeben, gespeichert in Ident (#264, KONZEPT-BAUSTEINE 2.74)
export { RoleAssignments, ROLE_ASSIGNMENTS_LABELS } from './components/role-assignments';
export type {
    RoleAssignmentsData,
    RoleAssignmentsProps,
    RoleAssignmentsLabels,
    AssignmentPerson,
    AssignedRole,
    AssignableRole,
    AssignmentAction,
    AssignmentRequest,
    AssignmentProblem,
    AssignmentResult,
    SuspensionReason,
} from './components/role-assignments';

// Zugehörigkeiten und Übersicht der Organisation im Portal von Ident (#255, KONZEPT-BAUSTEINE 2.76)
export { Memberships, MEMBERSHIPS_LABELS } from './components/memberships';
export type {
    MembershipsData,
    MembershipsProps,
    MembershipsLabels,
    MembershipRequest,
    MembershipResult,
    MembershipProblem,
    MembershipProposal,
    MembershipLogin,
    MembershipSource,
    MembershipRole,
    MemberFunctionRole,
    OrganizationMember,
} from './components/memberships';

// Anträge mit zweiter Person und Überprüfung der Zuweisungen im Portal von Ident (#255, KONZEPT-BAUSTEINE 2.76)
export { AccessRequests, ACCESS_REQUESTS_LABELS } from './components/access-requests';
export type {
    AccessRequestsData,
    AccessRequestsProps,
    AccessRequestsLabels,
    AccessRequest,
    AccessRequestKind,
    AccessRequestAction,
    AccessRequestDecision,
    AccessRequestProblem,
    AccessRequestResult,
} from './components/access-requests';
export { Invitations, INVITATIONS_LABELS } from './components/invitations';
export type {
    InvitationsData,
    InvitationsProps,
    InvitationsLabels,
    OpenInvitation,
    ClosedInvitation,
    InvitationRequest,
    InvitationOutcome,
    InvitationProblem,
    InvitationResult,
    InvitationListLimits,
    InvitationListCheck,
} from './components/invitations';
export { MembershipComparison, MEMBERSHIP_COMPARISON_LABELS } from './components/membership-comparison';
export type {
    MembershipComparisonData,
    MembershipComparisonProps,
    MembershipComparisonLabels,
    MembershipComparisonOutcome,
    MembershipComparisonRequest,
    MissingMember,
    IncomparableMember,
    ComparisonProblem,
    ComparisonResult,
} from './components/membership-comparison';
export { RoleMapping, ROLE_MAPPING_LABELS } from './components/role-mapping';
export type {
    RoleMappingData,
    RoleMappingProps,
    RoleMappingLabels,
    RoleMappingModule,
    RoleMappingEntry,
    RoleMappingRequest,
    RoleMappingProblem,
    RoleMappingResult,
    MappingDecision,
} from './components/role-mapping';
export { AccessReview, ACCESS_REVIEW_LABELS } from './components/access-review';
export type {
    AccessReviewData,
    AccessReviewProps,
    AccessReviewLabels,
    AccessReviewDecision,
    AccessReviewProblem,
    AccessReviewResult,
    ReviewDecision,
    ReviewItem,
    ReviewPerson,
} from './components/access-review';

// Entwicklermodus: UI-Bausteine in den Modulen anzeigen (#281, DS39, KONZEPT-BAUSTEINE 2.75)
export { DeveloperMode, developerModeCommands, DEVELOPER_MODE_EVENT } from './components/developer-mode';
export type { DeveloperModeProps } from './components/developer-mode';

// Gerätevorschau: aktuelle Seite als Handy oder Tablet (#365, KONZEPT-BAUSTEINE 2.79)
export { DevicePreview, isDevicePreview, PREVIEW_DEVICE_SIZES } from './components/device-preview';
export type { DevicePreviewProps, PreviewDevice } from './components/device-preview';

// Stile: Modul-Symbole und Startbild für öffentliche Seiten (#287, DS20, KONZEPT-OBERFLAECHE 2.1a)
export { ModuleSymbol, moduleSymbolName } from './components/module-symbol';
export type { ModuleSymbolProps } from './components/module-symbol';
export { PublicHero } from './components/public-hero';
export type { PublicHeroProps, PublicHeroModule } from './components/public-hero';
export { useModuleSymbols, useStil, resolveModuleSymbols } from './lib/stil';
export type { ModuleSymbolSet } from './lib/stil';

// Einmalcode, zweiter Schritt der Anmeldung und zweiten Faktor einrichten (#374, KONZEPT-BAUSTEINE 2.47, 2.80, 2.81)
export { LoginProviders, OneTimeCodeForm } from './components/auth';
export type { OneTimeCodeFormProps, OneTimeCodeValues } from './components/auth';
export { OneTimeCodeInput } from './components/one-time-code';
export type { OneTimeCodeInputProps } from './components/one-time-code';
export { RecoveryCodes, TwoFactorSetup } from './components/two-factor';
export type { RecoveryCodesProps, TwoFactorResult, TwoFactorSetupProps } from './components/two-factor';
export { QrCode } from './components/qr-code';
export type { QrCodeProps } from './components/qr-code';

// Arbeiten mit Listen und Datensätzen (UI-Review 26.12.2026, #390, #391, #393, KONZEPT-BAUSTEINE 2.82–2.87)
export { FilterChips } from './components/filter-chips';
export type { ActiveFilter, FilterChipsProps } from './components/filter-chips';
export { SelectionBar } from './components/selection-bar';
export type { SelectionBarProps } from './components/selection-bar';
export { ExportMenu } from './components/export-menu';
export type { ExportFormat, ExportMenuProps } from './components/export-menu';
export { RecordSections, RecordTabs } from './components/record-tabs';
export type { RecordSection, RecordTabsProps } from './components/record-tabs';
export { closeOtherRecordTabs, closeRecordTab, emptyRecordTabs, MAX_RECORD_TABS, openRecordTab, pinRecordTab } from './lib/record-tabs';
export type { RecordTab, RecordTabsState } from './lib/record-tabs';
export { ProtectedValue } from './components/protected-value';
export type { ProtectedValueProps } from './components/protected-value';
export { ALPHABET, AlphabetBar, letterOf } from './components/alphabet-bar';
export type { AlphabetBarProps } from './components/alphabet-bar';

// Fehlerseiten, auch als fertige HTML-Dateien (#395, KONZEPT-BAUSTEINE 2.88)
export { ErrorPage } from './components/error-page';
export type { ErrorPageProps } from './components/error-page';
export { ERROR_PAGES, errorPageKind } from './lib/error-pages';
export type { ErrorPageKind } from './lib/error-pages';

// Sprache der Bausteintexte (#400, KONZEPT-BAUSTEINE 2.89); Kataloge: @eduksx/ui/languages/en und /gsw
export { setUiLanguage, tr as uiText, UI_LANGUAGES, uiLanguage, useUiLanguage } from './lib/i18n';
export type { UiCatalog } from './lib/i18n';

// Wünsche aus EduKSX-Registry (#440–#445, KONZEPT-BAUSTEINE 2.1a, 2.18a, 2.19, 2.25a, 2.38a, 2.51)
export { SaveButton } from './components/form-page';
export type { SaveButtonProps } from './components/form-page';
export { EditSheet } from './components/edit-sheet';
export type { EditSheetProps } from './components/edit-sheet';
export { SPLIT_EDIT_KEY, SPLIT_EDIT_MIN_WIDTH, SplitEditView } from './components/split-edit-view';
export type { SplitEditViewProps } from './components/split-edit-view';
export { TextButton, textButtonClasses } from './components/text-button';
export type { TextButtonProps } from './components/text-button';
export { ButtonRow } from './components/button-row';
export type { ButtonRowProps } from './components/button-row';
export { PictureHeader } from './components/picture-header';
export type { PictureHeaderProps } from './components/picture-header';
export { useTabParam } from './lib/tab-param';

// Wünsche aus EduKSX-Registry, Runde 2 (#451–#458, KONZEPT-BAUSTEINE 2.18b, 2.22a, 2.38, 2.39a, 2.41, 2.53, 2.90)
export { calendarDragProps } from './components/calendar';
export type { CalendarBusy, CalendarCategory, CalendarDrop, CalendarMove, CalendarSlot } from './components/calendar';
export { StatusBadge, WORK_STATUS_LABELS } from './components/status-badge';
export type { StatusBadgeProps, WorkStatus } from './components/status-badge';
export { CountProgress, CountProgressList } from './components/progress';
export type { CountProgressProps } from './components/progress';
export { ChoiceButtons, ChoiceButtonsHint } from './components/choice-buttons';
export type { ChoiceButtonsProps, ChoiceOption } from './components/choice-buttons';
export { MetricGroup } from './components/card';
export { WorklistBar, WorklistItem } from './components/worklist';
export type { WorklistBarProps, WorklistItemProps } from './components/worklist';
export { useWorklist, worklistStep } from './lib/worklist';
export type { Worklist, WorklistStep } from './lib/worklist';
export { HelpSheet } from './components/help-sheet';
export type { HelpSheetProps } from './components/help-sheet';

// Systemzustand aus EduKSX-Core (#479, KONZEPT-BAUSTEINE 2.91)
export { SYSTEM_STATUS_LABELS, SystemStatus, systemStatusOf } from './components/system-status';
export type { SystemCheckStatus, SystemStage, SystemStatusCheck, SystemStatusData, SystemStatusLabels, SystemStatusProps } from './components/system-status';

// Bausteine für die Module, 0.19.0 (#474–#478, #480–#482, KONZEPT-BAUSTEINE 2.92–2.99)
export { RouterLinks, routerLinkUrl } from './components/router-links';
export type { RouterLinksProps } from './components/router-links';
export { installBackGuard, leavePage, useBackGuard } from './lib/back-guard';
export { useLeaveGuard } from './lib/edit-guard';
export type { LeaveGuardOptions } from './lib/edit-guard';
export { EntrySwitch, neighbours } from './components/entry-switch';
export type { EntrySwitchItem, EntrySwitchProps } from './components/entry-switch';
export { StepUpDialog, useStepUp } from './components/step-up-dialog';
export type { StepUp, StepUpAfter, StepUpDialogProps } from './components/step-up-dialog';
export { HeaderTools, pagesFromNav } from './components/header-tools';
export type { HeaderPage, HeaderTool, HeaderToolsProps } from './components/header-tools';
export { EnvironmentVariables } from './components/environment-variables';
export type { EnvironmentGroup, EnvironmentVariable, EnvironmentVariablesProps } from './components/environment-variables';
export { DatabaseSchema } from './components/database-schema';
export type { DatabaseSchemaProps, SchemaColumn, SchemaTable } from './components/database-schema';
export { PageAccess } from './components/page-access';
export type { PageAccessEntry, PageAccessProps } from './components/page-access';

// Bausteine für die Module, 0.20.0 (#497, #498, #501, #505, KONZEPT-BAUSTEINE 2.4, 2.20a, 2.100, 2.101)
export { WideContent } from './components/wide-content';
export type { WideContentProps } from './components/wide-content';
export { MorePages } from './components/more-pages';
export type { MorePagesProps } from './components/more-pages';
export { OPERATOR_LABELS, OperatorDetails } from './components/operator-details';
export type { OperatorData, OperatorDetailsProps, OperatorField } from './components/operator-details';
export { createPasskey, passkeyFailureText, signInWithPasskey } from './lib/passkey';
export type { PasskeyFailure, PasskeyRequest, PasskeyResult } from './lib/passkey';
export { PasskeyList } from './components/passkey-list';
export type { PasskeyActionResult, PasskeyEntry, PasskeyListProps } from './components/passkey-list';

// Import und Seitenaufbau, 0.20.0 (#502, #503, #504, KONZEPT-BAUSTEINE 2.52a, 2.102, 2.103)
export { csvText, downloadCsv, readTextFile } from './lib/csv';
export { ImportResult, ListInput } from './components/list-import';
export type { ImportLine, ImportResultProps, ImportRow, ImportStatus, ListInputProps } from './components/list-import';
export { PageSection, SectionNote } from './components/page-section';
export type { PageSectionProps } from './components/page-section';

// «Mit Microsoft anmelden» in MailConnections (#522, Core #695); stabil, sobald Core die Schnittstelle veröffentlicht hat
export { MICROSOFT_SIGN_IN_LABELS } from './lib/core-mail';
export type { MailAuthMethod, MicrosoftSignInResult } from './lib/core-mail';

// Ablauf der Bestätigung, Textvergleich, Sicherungen und Mail-Protokoll, 0.21.0 (#499, #506, #508, #509, KONZEPT-BAUSTEINE 2.95, 2.105 bis 2.107)
export { FreshnessNotice, useFreshness } from './components/freshness';
export type { Freshness, FreshnessNoticeProps, FreshnessOptions, FreshnessState } from './components/freshness';
export { TextComparison } from './components/text-comparison';
export type { TextComparisonProps, TextComparisonView } from './components/text-comparison';
export { compareTexts, textParagraphs } from './lib/text-diff';
export type { TextChange } from './lib/text-diff';
export { BackupList } from './components/backup-list';
export type { BackupItem, BackupListProps, BackupProblem } from './components/backup-list';
export { MailLog } from './components/mail-log';
export type { MailLogData, MailLogProps } from './components/mail-log';
export type { StoredTimeZone } from './lib/server-time';

// Administrationsseiten zu EduKSX-Core, 0.21.0 (#495, #507, #514, #515, #516, KONZEPT-BAUSTEINE 2.108 bis 2.119)
export type { AdminAccountHit, AdminPageProps, AdminPerson, AdminStepAnswer } from './lib/admin-page';
export { RuntimeInfo } from './components/runtime-info';
export type { RuntimeInfoData, RuntimeInfoProps } from './components/runtime-info';
export { JobQueue } from './components/job-queue';
export type { JobQueueData, JobQueueProps, JobQueueStep } from './components/job-queue';
export { RetentionPreview } from './components/retention-preview';
export type { RetentionPreviewData, RetentionPreviewProps, SmallCount } from './components/retention-preview';
export { TrashList } from './components/trash-list';
export type { TrashListData, TrashListProps } from './components/trash-list';
export { ArchiveOffers } from './components/archive-offers';
export type { ArchiveOffersData, ArchiveOffersProps, ArchiveOffersStep } from './components/archive-offers';
export { RoleRequests } from './components/role-requests';
export type { RoleRequestStatus, RoleRequestsData, RoleRequestsProps, RoleRequestsStep } from './components/role-requests';
export { ModuleSettings } from './components/module-settings';
export type { ModuleSettingsData, ModuleSettingsProps, ModuleSettingsStep, SettingItem, SettingValue } from './components/module-settings';
export { AccountManagement } from './components/account-management';
export type { AccountManagementData, AccountManagementProps, AccountManagementStep, AccountResetResult, ExtraAccountRow, ManagedAccountItem } from './components/account-management';
export { ServiceAccounts } from './components/service-accounts';
export type { ServiceAccountItem, ServiceAccountsData, ServiceAccountsProps, ServiceAccountsStep, ServiceTokenItem, ServiceTokenResult } from './components/service-accounts';
export { SecurityLogView } from './components/security-log';
export type { SecurityLogData, SecurityLogEntry, SecurityLogFilter, SecurityLogPage, SecurityLogStep, SecurityLogSubject, SecurityLogViewProps } from './components/security-log';
export { DisclosureRequests } from './components/disclosure-requests';
export type { DisclosureItem, DisclosureRequestsData, DisclosureRequestsProps, DisclosureStep } from './components/disclosure-requests';
