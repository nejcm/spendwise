/**
 * Lucide icons wrapped with `withUniwind` so `className` (and `colorClassName`) work on Android.
 * Import icons from here — not from `lucide-react-native` directly.
 * Import each icon by subpath: Metro does not tree-shake, so the package root bundles every icon.
 */
import type { LucideProps } from 'lucide-react-native';
import type { ComponentType } from 'react';
import LucideALargeSmall from 'lucide-react-native/icons/a-large-small';
import LucideArchive from 'lucide-react-native/icons/archive';
import LucideArrowDown from 'lucide-react-native/icons/arrow-down';
import LucideArrowDownRight from 'lucide-react-native/icons/arrow-down-right';
import LucideArrowDownUp from 'lucide-react-native/icons/arrow-down-up';
import LucideArrowLeftIcon from 'lucide-react-native/icons/arrow-left';
import LucideArrowLeftRight from 'lucide-react-native/icons/arrow-left-right';
import LucideArrowRight from 'lucide-react-native/icons/arrow-right';
import LucideArrowUp from 'lucide-react-native/icons/arrow-up';
import LucideArrowUpRight from 'lucide-react-native/icons/arrow-up-right';
import LucideBanknote from 'lucide-react-native/icons/banknote';
import LucideBell from 'lucide-react-native/icons/bell';
import LucideBot from 'lucide-react-native/icons/bot';
import LucideBotMessageSquare from 'lucide-react-native/icons/bot-message-square';
import LucideBrain from 'lucide-react-native/icons/brain';
import LucideBrainCircuit from 'lucide-react-native/icons/brain-circuit';
import LucideBug from 'lucide-react-native/icons/bug';
import LucideCalendar from 'lucide-react-native/icons/calendar';
import LucideCamera from 'lucide-react-native/icons/camera';
import LucideChartNoAxesColumn from 'lucide-react-native/icons/chart-no-axes-column';
import LucidePieChart from 'lucide-react-native/icons/chart-pie';
import LucideCheck from 'lucide-react-native/icons/check';
import LucideChevronDown from 'lucide-react-native/icons/chevron-down';
import LucideChevronLeft from 'lucide-react-native/icons/chevron-left';
import LucideChevronRight from 'lucide-react-native/icons/chevron-right';
import LucideChevronUp from 'lucide-react-native/icons/chevron-up';
import LucideCircleAlert from 'lucide-react-native/icons/circle-alert';
import LucideCircleDollarSign from 'lucide-react-native/icons/circle-dollar-sign';
import LucideHelpCircle from 'lucide-react-native/icons/circle-question-mark';
import LucideCopy from 'lucide-react-native/icons/copy';
import LucideDatabase from 'lucide-react-native/icons/database';
import LucideDatabaseBackupIcon from 'lucide-react-native/icons/database-backup';
import LucideDatabaseSearch from 'lucide-react-native/icons/database-search';
import LucideDatabaseZap from 'lucide-react-native/icons/database-zap';
import LucideDecimalsArrowRight from 'lucide-react-native/icons/decimals-arrow-right';
import LucideDownload from 'lucide-react-native/icons/download';
import LucideEllipsisVertical from 'lucide-react-native/icons/ellipsis-vertical';
import LucideEuro from 'lucide-react-native/icons/euro';
import LucideFileWarning from 'lucide-react-native/icons/file-exclamation-point';
import LucideFileText from 'lucide-react-native/icons/file-text';
import LucideGlobe from 'lucide-react-native/icons/globe';
import LucideGripVertical from 'lucide-react-native/icons/grip-vertical';
import LucideHeart from 'lucide-react-native/icons/heart';
import LucideHome from 'lucide-react-native/icons/house';
import LucideImport from 'lucide-react-native/icons/import';
import LucideInfo from 'lucide-react-native/icons/info';
import LucideLanguages from 'lucide-react-native/icons/languages';
import LucideLayoutGrid from 'lucide-react-native/icons/layout-grid';
import LucideLightbulb from 'lucide-react-native/icons/lightbulb';
import LucideLink from 'lucide-react-native/icons/link';
import LucideList from 'lucide-react-native/icons/list';
import LucideListChecks from 'lucide-react-native/icons/list-checks';
import LucideListFilter from 'lucide-react-native/icons/list-filter';
import LucideLock from 'lucide-react-native/icons/lock';
import LucideMinus from 'lucide-react-native/icons/minus';
import LucidePaintbrush from 'lucide-react-native/icons/paintbrush';
import LucidePause from 'lucide-react-native/icons/pause';
import LucidePencil from 'lucide-react-native/icons/pencil';
import LucidePencilOff from 'lucide-react-native/icons/pencil-off';
import LucidePlay from 'lucide-react-native/icons/play';
import LucidePlus from 'lucide-react-native/icons/plus';
import LucidePrinter from 'lucide-react-native/icons/printer';
import LucideRefreshCcw from 'lucide-react-native/icons/refresh-ccw';
import LucideRepeatIcon from 'lucide-react-native/icons/repeat';
import LucideScanLine from 'lucide-react-native/icons/scan-line';
import LucideSearch from 'lucide-react-native/icons/search';
import LucideSettings from 'lucide-react-native/icons/settings';
import LucideShare from 'lucide-react-native/icons/share';
import LucideShield from 'lucide-react-native/icons/shield';
import LucideSlidersHorizontal from 'lucide-react-native/icons/sliders-horizontal';
import LucideSparkle from 'lucide-react-native/icons/sparkle';
import LucideSparkles from 'lucide-react-native/icons/sparkles';
import LucideSquarePen from 'lucide-react-native/icons/square-pen';
import LucideSun from 'lucide-react-native/icons/sun';
import LucideTimer from 'lucide-react-native/icons/timer';
import LucideTrashIcon from 'lucide-react-native/icons/trash';
import LucideTrendingDown from 'lucide-react-native/icons/trending-down';
import LucideTrendingUp from 'lucide-react-native/icons/trending-up';
import LucideAlertTriangle from 'lucide-react-native/icons/triangle-alert';
import LucideUpload from 'lucide-react-native/icons/upload';
import LucideUser from 'lucide-react-native/icons/user';
import LucideX from 'lucide-react-native/icons/x';
import { createElement } from 'react';
import { withUniwind } from 'uniwind';

export type { LucideIcon, LucideProps } from 'lucide-react-native';

/** Use for props that accept any icon from this module (wrapped `withUniwind` components). */
export type UniwindLucideIcon = ComponentType<
  LucideProps & { className?: string; colorClassName?: string; fontClassName?: string }
>;

interface UniwindLucideProps extends LucideProps {
  className?: string;
  colorClassName?: string;
  fontClassName?: string;
}

function createIcon(Icon: ComponentType<LucideProps>): UniwindLucideIcon {
  function IconAdapter({ colorClassName: _colorClassName, fontClassName: _fontClassName, ...props }: UniwindLucideProps) {
    return createElement(Icon, props);
  }

  return withUniwind(IconAdapter) as UniwindLucideIcon;
}

export const ALargeSmall = createIcon(LucideALargeSmall);
export const AlertTriangle = createIcon(LucideAlertTriangle);
export const Archive = createIcon(LucideArchive);
export const ArrowDown = createIcon(LucideArrowDown);
export const ArrowDownUp = createIcon(LucideArrowDownUp);
export const ArrowLeftIcon = createIcon(LucideArrowLeftIcon);
export const ArrowLeftRight = createIcon(LucideArrowLeftRight);
export const ArrowRight = createIcon(LucideArrowRight);
export const ArrowRightIcon = createIcon(LucideArrowRight);
export const ArrowUp = createIcon(LucideArrowUp);
export const Banknote = createIcon(LucideBanknote);
export const Bell = createIcon(LucideBell);
export const Bot = createIcon(LucideBot);
export const BotIcon = createIcon(LucideBot);
export const BotMessageSquare = createIcon(LucideBotMessageSquare);
export const Brain = createIcon(LucideBrain);
export const BrainCircuit = createIcon(LucideBrainCircuit);
export const Calendar = createIcon(LucideCalendar);
export const Camera = createIcon(LucideCamera);
export const ChartNoAxesColumn = createIcon(LucideChartNoAxesColumn);
export const Check = createIcon(LucideCheck);
export const ChevronDown = createIcon(LucideChevronDown);
export const CircleAlert = createIcon(LucideCircleAlert);
export const CircleDollarSign = createIcon(LucideCircleDollarSign);
export const Copy = createIcon(LucideCopy);
export const Database = createIcon(LucideDatabase);
export const DatabaseBackupIcon = createIcon(LucideDatabaseBackupIcon);
export const DatabaseSearch = createIcon(LucideDatabaseSearch);
export const DatabaseZap = createIcon(LucideDatabaseZap);
export const DecimalsArrowRight = createIcon(LucideDecimalsArrowRight);
export const Download = createIcon(LucideDownload);
export const EllipsisVertical = createIcon(LucideEllipsisVertical);
export const Euro = createIcon(LucideEuro);
export const FileWarning = createIcon(LucideFileWarning);
export const GripVertical = createIcon(LucideGripVertical);
export const HelpCircle = createIcon(LucideHelpCircle);
export const Home = createIcon(LucideHome);
export const Import = createIcon(LucideImport);
export const Info = createIcon(LucideInfo);
export const Languages = createIcon(LucideLanguages);
export const LayoutGrid = createIcon(LucideLayoutGrid);
export const ListFilter = createIcon(LucideListFilter);
export const Lightbulb = createIcon(LucideLightbulb);
export const Link = createIcon(LucideLink);
export const Minus = createIcon(LucideMinus);
export const List = createIcon(LucideList);
export const ListChecks = createIcon(LucideListChecks);
export const Pencil = createIcon(LucidePencil);
export const PencilOff = createIcon(LucidePencilOff);
export const PieChart = createIcon(LucidePieChart);
export const PlayIcon = createIcon(LucidePlay);
export const Plus = createIcon(LucidePlus);
export const PlusIcon = createIcon(LucidePlus);
export const Printer = createIcon(LucidePrinter);
export const RefreshCcw = createIcon(LucideRefreshCcw);
export const ScanLine = createIcon(LucideScanLine);
export const Search = createIcon(LucideSearch);
export const Share = createIcon(LucideShare);
export const Shield = createIcon(LucideShield);
export const Sun = createIcon(LucideSun);
export const TrashIcon = createIcon(LucideTrashIcon);
export const TrendingDown = createIcon(LucideTrendingDown);
export const TrendingUp = createIcon(LucideTrendingUp);
export const Upload = createIcon(LucideUpload);
export const User = createIcon(LucideUser);
export const UserIcon = createIcon(LucideUser);
export const X = createIcon(LucideX);
export const Settings = createIcon(LucideSettings);
export const SlidersHorizontal = createIcon(LucideSlidersHorizontal);
export const Sparkle = createIcon(LucideSparkle);
export const Sparkles = createIcon(LucideSparkles);
export const SquarePen = createIcon(LucideSquarePen);
export const PauseIcon = createIcon(LucidePause);
export const Paintbrush = createIcon(LucidePaintbrush);
export const ChevronRight = createIcon(LucideChevronRight);
export const ChevronLeft = createIcon(LucideChevronLeft);
export const ChevronUp = createIcon(LucideChevronUp);
export const RepeatIcon = createIcon(LucideRepeatIcon);
export const ArrowUpRight = createIcon(LucideArrowUpRight);
export const ArrowDownRight = createIcon(LucideArrowDownRight);
export const Bug = createIcon(LucideBug);
export const Timer = createIcon(LucideTimer);
export const FileText = createIcon(LucideFileText);
export const Globe = createIcon(LucideGlobe);
export const Heart = createIcon(LucideHeart);
export const Lock = createIcon(LucideLock);
