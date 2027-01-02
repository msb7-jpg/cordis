/**
 * @module ui/components/ui/icons
 * @description Camada única e intercambiável de ícones do Cordis.
 *
 * Atualmente conectada ao **Lucide** (`lucide-react`) com acabamento **sharp**
 * (terminações quadradas, junções `miter` e `strokeWidth` uniforme) inspirado em
 * consoles desktop minimalistas como o Hex (`anomalyco/hex`).
 *
 * Para trocar a biblioteca inteira no futuro (`@material-symbols-svg/react`,
 * `@tabler/icons-react`, `@phosphor-icons/react`, etc.), basta editar este único arquivo.
 */

import type { ComponentType, SVGProps } from 'react';
import {
  Activity as RawActivity,
  AlertCircle as RawAlertCircle,
  AlertTriangle as RawAlertTriangle,
  ArrowDown as RawArrowDown,
  ArrowLeft as RawArrowLeft,
  ArrowRight as RawArrowRight,
  ArrowUp as RawArrowUp,
  Ban as RawBan,
  BarChart3 as RawBarChart3,
  Bell as RawBell,
  BookOpen as RawBookOpen,
  Braces as RawBraces,
  Calendar as RawCalendar,
  Check as RawCheck,
  CheckCircle2 as RawCheckCircle2,
  ChevronDown as RawChevronDown,
  ChevronLeft as RawChevronLeft,
  ChevronRight as RawChevronRight,
  ChevronUp as RawChevronUp,
  CircleCheck as RawCircleCheck,
  Clock as RawClock,
  Columns2 as RawColumns2,
  Compass as RawCompass,
  Copy as RawCopy,
  CornerDownLeft as RawCornerDownLeft,
  Cpu as RawCpu,
  Download as RawDownload,
  ExternalLink as RawExternalLink,
  Eye as RawEye,
  EyeOff as RawEyeOff,
  FileArchive as RawFileArchive,
  FilePlus2 as RawFilePlus2,
  FileText as RawFileText,
  SquarePlay as RawFilm,
  Folder as RawFolder,
  FolderInput as RawFolderInput,
  FolderOpen as RawFolderOpen,
  FolderPlus as RawFolderPlus,
  GalleryVerticalEnd as RawGalleryVerticalEnd,
  GitBranch as RawGitBranch,
  GitMerge as RawGitMerge,
  Globe as RawGlobe,
  GripVertical as RawGripVertical,
  Headphones as RawHeadphones,
  HelpCircle as RawHelpCircle,
  History as RawHistory,
  Image as RawImage,
  ImageOff as RawImageOff,
  Keyboard as RawKeyboard,
  Layers as RawLayers,
  Lightbulb as RawLightbulb,
  ListMusic as RawListMusic,
  Loader2 as RawLoader2,
  Lock as RawLock,
  Maximize2 as RawMaximize2,
  MessageSquare as RawMessageSquare,
  MessageSquareText as RawMessageSquareText,
  Minus as RawMinus,
  Monitor as RawMonitor,
  MonitorOff as RawMonitorOff,
  MoreHorizontal as RawMoreHorizontal,
  Music as RawMusic,
  Paintbrush as RawPaintbrush,
  Palette as RawPalette,
  Pause as RawPause,
  Pencil as RawPencil,
  Play as RawPlay,
  Plug as RawPlug,
  Plus as RawPlus,
  Power as RawPower,
  Presentation as RawPresentation,
  QrCode as RawQrCode,
  Radio as RawRadio,
  Redo2 as RawRedo2,
  RefreshCw as RawRefreshCw,
  Repeat as RawRepeat,
  RotateCcw as RawRotateCcw,
  Save as RawSave,
  Search as RawSearch,
  Send as RawSend,
  Settings as RawSettings,
  Shuffle as RawShuffle,
  SkipBack as RawSkipBack,
  SkipForward as RawSkipForward,
  Sliders as RawSliders,
  SlidersHorizontal as RawSlidersHorizontal,
  Smartphone as RawSmartphone,
  Snowflake as RawSnowflake,
  Aperture as RawAperture,
  Flame as RawFlame,
  Square as RawSquare,
  SquareDashed as RawSquareDashed,
  Terminal as RawTerminal,
  Timer as RawTimer,
  Trash2 as RawTrash2,
  Tv as RawTv,
  Undo2 as RawUndo2,
  Upload as RawUpload,
  Video as RawVideo,
  Volume2 as RawVolume2,
  VolumeX as RawVolumeX,
  WandSparkles as RawWandSparkles,
  Wifi as RawWifi,
  WifiOff as RawWifiOff,
  Workflow as RawWorkflow,
  X as RawX,
  XCircle as RawXCircle,
  Zap as RawZap,
} from 'lucide-react';

const UNIFORM_STROKE_WIDTH = 1.5;

/**
 * Contrato agnóstico de propriedades para qualquer ícone do sistema.
 */
export interface IconProps extends SVGProps<SVGSVGElement> {
  size?: number | string;
  strokeWidth?: number | string;
}

export type IconComponent = ComponentType<IconProps>;

function adaptIcon(Component: IconComponent): IconComponent {
  function AdaptedIcon({ size, strokeWidth: _strokeWidth, ...props }: IconProps) {
    return <Component size={size} strokeWidth={UNIFORM_STROKE_WIDTH} {...props} />;
  }
  return AdaptedIcon;
}

export const Activity = adaptIcon(RawActivity);
export const AlertCircle = adaptIcon(RawAlertCircle);
export const AlertTriangle = adaptIcon(RawAlertTriangle);
export const ArrowDown = adaptIcon(RawArrowDown);
export const ArrowLeft = adaptIcon(RawArrowLeft);
export const ArrowRight = adaptIcon(RawArrowRight);
export const ArrowUp = adaptIcon(RawArrowUp);
export const Ban = adaptIcon(RawBan);
export const BarChart3 = adaptIcon(RawBarChart3);
export const Bell = adaptIcon(RawBell);
export const BookOpen = adaptIcon(RawBookOpen);
export const Braces = adaptIcon(RawBraces);
export const Calendar = adaptIcon(RawCalendar);
export const Check = adaptIcon(RawCheck);
export const CheckCircle2 = adaptIcon(RawCheckCircle2);
export const ChevronDown = adaptIcon(RawChevronDown);
export const ChevronLeft = adaptIcon(RawChevronLeft);
export const ChevronRight = adaptIcon(RawChevronRight);
export const ChevronUp = adaptIcon(RawChevronUp);
export const CircleCheck = adaptIcon(RawCircleCheck);
export const Clock = adaptIcon(RawClock);
export const Columns2 = adaptIcon(RawColumns2);
export const Compass = adaptIcon(RawCompass);
export const Copy = adaptIcon(RawCopy);
export const CornerDownLeft = adaptIcon(RawCornerDownLeft);
export const Cpu = adaptIcon(RawCpu);
export const Download = adaptIcon(RawDownload);
export const ExternalLink = adaptIcon(RawExternalLink);
export const Eye = adaptIcon(RawEye);
export const EyeOff = adaptIcon(RawEyeOff);
export const FileArchive = adaptIcon(RawFileArchive);
export const FilePlus2 = adaptIcon(RawFilePlus2);
export const FileText = adaptIcon(RawFileText);
export const Film = adaptIcon(RawFilm);
export const Folder = adaptIcon(RawFolder);
export const FolderInput = adaptIcon(RawFolderInput);
export const FolderOpen = adaptIcon(RawFolderOpen);
export const FolderPlus = adaptIcon(RawFolderPlus);
export const GalleryVerticalEnd = adaptIcon(RawGalleryVerticalEnd);
export const GitBranch = adaptIcon(RawGitBranch);
export const GitMerge = adaptIcon(RawGitMerge);
export const Globe = adaptIcon(RawGlobe);
export const GripVertical = adaptIcon(RawGripVertical);
export const Headphones = adaptIcon(RawHeadphones);
export const HelpCircle = adaptIcon(RawHelpCircle);
export const History = adaptIcon(RawHistory);
export const Image = adaptIcon(RawImage);
export const ImageOff = adaptIcon(RawImageOff);
export const Keyboard = adaptIcon(RawKeyboard);
export const Layers = adaptIcon(RawLayers);
export const Lightbulb = adaptIcon(RawLightbulb);
export const ListMusic = adaptIcon(RawListMusic);
export const Loader2 = adaptIcon(RawLoader2);
function RawLyricsOff({ size = 24, strokeWidth = UNIFORM_STROKE_WIDTH, ...props }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <circle cx="8" cy="18" r="4" />
      <path d="M12 18v-3.2" />
      <path d="M12 8.8V2l7 4" />
      <line x1="2" x2="22" y1="2" y2="22" />
    </svg>
  );
}

export const Lock = adaptIcon(RawLock);
export const LyricsOff = adaptIcon(RawLyricsOff);
export const Maximize2 = adaptIcon(RawMaximize2);
export const MessageSquare = adaptIcon(RawMessageSquare);
export const MessageSquareText = adaptIcon(RawMessageSquareText);
export const Minus = adaptIcon(RawMinus);
export const Monitor = adaptIcon(RawMonitor);
export const MonitorOff = adaptIcon(RawMonitorOff);
export const MoreHorizontal = adaptIcon(RawMoreHorizontal);
export const Music = adaptIcon(RawMusic);
export const Paintbrush = adaptIcon(RawPaintbrush);
export const Palette = adaptIcon(RawPalette);
export const Pause = adaptIcon(RawPause);
export const Pencil = adaptIcon(RawPencil);
export const Play = adaptIcon(RawPlay);
export const Plug = adaptIcon(RawPlug);
export const Plus = adaptIcon(RawPlus);
export const Power = adaptIcon(RawPower);
export const Presentation = adaptIcon(RawPresentation);
export const QrCode = adaptIcon(RawQrCode);
export const Radio = adaptIcon(RawRadio);
export const Redo2 = adaptIcon(RawRedo2);
export const RefreshCw = adaptIcon(RawRefreshCw);
export const Repeat = adaptIcon(RawRepeat);
export const RotateCcw = adaptIcon(RawRotateCcw);
export const Save = adaptIcon(RawSave);
export const Search = adaptIcon(RawSearch);
export const Send = adaptIcon(RawSend);
export const Settings = adaptIcon(RawSettings);
export const Shuffle = adaptIcon(RawShuffle);
export const SkipBack = adaptIcon(RawSkipBack);
export const SkipForward = adaptIcon(RawSkipForward);
export const Sliders = adaptIcon(RawSliders);
export const SlidersHorizontal = adaptIcon(RawSlidersHorizontal);
export const Smartphone = adaptIcon(RawSmartphone);
export const Snowflake = adaptIcon(RawSnowflake);
export const Aperture = adaptIcon(RawAperture);
export const Flame = adaptIcon(RawFlame);
export const Square = adaptIcon(RawSquare);
export const SquareDashed = adaptIcon(RawSquareDashed);
export const Terminal = adaptIcon(RawTerminal);
export const Timer = adaptIcon(RawTimer);
export const Trash2 = adaptIcon(RawTrash2);
export const Tv = adaptIcon(RawTv);
export const Undo2 = adaptIcon(RawUndo2);
export const Upload = adaptIcon(RawUpload);
export const Video = adaptIcon(RawVideo);
export const Volume2 = adaptIcon(RawVolume2);
export const VolumeX = adaptIcon(RawVolumeX);
export const WandSparkles = adaptIcon(RawWandSparkles);
export const Wifi = adaptIcon(RawWifi);
export const WifiOff = adaptIcon(RawWifiOff);
export const Workflow = adaptIcon(RawWorkflow);
export const X = adaptIcon(RawX);
export const XCircle = adaptIcon(RawXCircle);
export const Zap = adaptIcon(RawZap);
