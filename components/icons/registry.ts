import type { IconShapeComponent } from './types';
import { ArrowDownIcon } from './ArrowDownIcon';
import { BagIcon } from './BagIcon';
import { BellIcon } from './BellIcon';
import { BookmarkIcon } from './BookmarkIcon';
import { CheckmarkIcon } from './CheckmarkIcon';
import { ChevronBackIcon } from './ChevronBackIcon';
import { ChevronForwardIcon } from './ChevronForwardIcon';
import { ChevronUpIcon } from './ChevronUpIcon';
import { CloseIcon } from './CloseIcon';
import { CloudUploadIcon } from './CloudUploadIcon';
import { CommentIcon } from './CommentIcon';
import { CompassIcon } from './CompassIcon';
import { DiamondIcon } from './DiamondIcon';
import { DocumentIcon } from './DocumentIcon';
import { EditIcon } from './EditIcon';
import { EllipsisIcon } from './EllipsisIcon';
import { EyeIcon } from './EyeIcon';
import { FlagIcon } from './FlagIcon';
import { GiftIcon } from './GiftIcon';
import { GlobeIcon } from './GlobeIcon';
import { GridIcon } from './GridIcon';
import { HeartIcon } from './HeartIcon';
import { HomeIcon } from './HomeIcon';
import { ImageIcon } from './ImageIcon';
import { LayersIcon } from './LayersIcon';
import { LinkIcon } from './LinkIcon';
import { LockIcon } from './LockIcon';
import { LogOutIcon } from './LogOutIcon';
import { LogoAppleIcon } from './LogoAppleIcon';
import { LogoFacebookIcon } from './LogoFacebookIcon';
import { LogoGoogleIcon } from './LogoGoogleIcon';
import { MailIcon } from './MailIcon';
import { MenuIcon } from './MenuIcon';
import { MusicIcon } from './MusicIcon';
import { PauseIcon } from './PauseIcon';
import { PeopleIcon } from './PeopleIcon';
import { PlayIcon } from './PlayIcon';
import { PlusIcon } from './PlusIcon';
import { ProfileIcon } from './ProfileIcon';
import { RadioIcon } from './RadioIcon';
import { RepeatIcon } from './RepeatIcon';
import { SearchIcon } from './SearchIcon';
import { SendIcon } from './SendIcon';
import { SettingsIcon } from './SettingsIcon';
import { ShareIcon } from './ShareIcon';
import { ShieldIcon } from './ShieldIcon';
import { SparklesIcon } from './SparklesIcon';
import { SquareIcon } from './SquareIcon';
import { StatsIcon } from './StatsIcon';
import { TrashIcon } from './TrashIcon';
import { TrophyIcon } from './TrophyIcon';
import { VideocamIcon } from './VideocamIcon';
import { VolumeIcon } from './VolumeIcon';
import { VerifiedCheckIcon } from './VerifiedCheckIcon';
import { LevelBadgeIcon } from './LevelBadgeIcon';
import { VolumeMuteIcon } from './VolumeMuteIcon';
import { WalletIcon } from './WalletIcon';
import { LevelUjoncIcon } from './LevelUjoncIcon';
import { LevelFelfedezoIcon } from './LevelFelfedezoIcon';
import { LevelAlkotoIcon } from './LevelAlkotoIcon';
import { LevelSztarIcon } from './LevelSztarIcon';
import { LevelLegendaIcon } from './LevelLegendaIcon';
import { LevelVorqyneIkonIcon } from './LevelVorqyneIkonIcon';
import { FallbackIcon } from './FallbackIcon';
import { FlameIcon } from './FlameIcon';
import { TvIcon } from './TvIcon';
import { SlidersIcon } from './SlidersIcon';

// Központi ikon-registry: név -> külön modulban élő ikonkomponens.
// Egy ikon cseréje = csak a saját components/icons/<Nev>Icon.tsx fájlja;
// ide csak akkor kell nyúlni, ha teljesen új név kerül be.
export const iconRegistry: Record<string, IconShapeComponent> = {
  'home': HomeIcon,
  'compass': CompassIcon,
  'play': PlayIcon,
  'film': PlayIcon,
  'profile': ProfileIcon,
  'person': ProfileIcon,
  'plus': PlusIcon,
  'add': PlusIcon,
  'logo-google': LogoGoogleIcon,
  'logo-apple': LogoAppleIcon,
  'logo-facebook': LogoFacebookIcon,
  'heart': HeartIcon,
  'comment': CommentIcon,
  'chatbubble': CommentIcon,
  'chatbubbles': CommentIcon,
  'bookmark': BookmarkIcon,
  'share': ShareIcon,
  'edit': EditIcon,
  'create': EditIcon,
  'search': SearchIcon,
  'chevron-back': ChevronBackIcon,
  'arrow-undo': ChevronBackIcon,
  'chevron-forward': ChevronForwardIcon,
  'arrow-forward': ChevronForwardIcon,
  'return-down-forward': ChevronForwardIcon,
  'chevron-up': ChevronUpIcon,
  'arrow-up': ChevronUpIcon,
  'arrow-down': ArrowDownIcon,
  'close': CloseIcon,
  'checkmark': CheckmarkIcon,
  'verified-check': VerifiedCheckIcon,
  'level-badge': LevelBadgeIcon,
  'level-ujonc': LevelUjoncIcon,
  'level-felfedezo': LevelFelfedezoIcon,
  'level-alkoto': LevelAlkotoIcon,
  'level-sztar': LevelSztarIcon,
  'level-legenda': LevelLegendaIcon,
  'level-vorqyne-ikon': LevelVorqyneIkonIcon,
  'leaderboard': TrophyIcon,
  'checkbox': CheckmarkIcon,
  'link': LinkIcon,
  'lock': LockIcon,
  'lock-closed': LockIcon,
  'shield': ShieldIcon,
  'shield-checkmark': ShieldIcon,
  'eye': EyeIcon,
  'eye-off': EyeIcon,
  'bell': BellIcon,
  'notifications': BellIcon,
  'mail': MailIcon,
  'send': SendIcon,
  'trash': TrashIcon,
  'settings': SettingsIcon,
  'options': SlidersIcon,
  'tv': TvIcon,
  'image': ImageIcon,
  'images': ImageIcon,
  'camera': ImageIcon,
  'videocam': VideocamIcon,
  'videocam-off': VideocamIcon,
  'radio': RadioIcon,
  'pulse': RadioIcon,
  'gift': GiftIcon,
  'wallet': WalletIcon,
  'cash': WalletIcon,
  'receipt': WalletIcon,
  'sparkles': SparklesIcon,
  'flash': SparklesIcon,
  'flame': FlameIcon,
  'trophy': TrophyIcon,
  'music': MusicIcon,
  'musical-notes': MusicIcon,
  'menu': MenuIcon,
  'grid': GridIcon,
  'repeat': RepeatIcon,
  'people': PeopleIcon,
  'person-add': PeopleIcon,
  'globe': GlobeIcon,
  'earth': GlobeIcon,
  'document': DocumentIcon,
  'folder': DocumentIcon,
  'bag': BagIcon,
  'pricetag': BagIcon,
  'stats': StatsIcon,
  'bar-chart': StatsIcon,
  'analytics': StatsIcon,
  'cloud-upload': CloudUploadIcon,
  'volume': VolumeIcon,
  'volume-high': VolumeIcon,
  'volume-mute': VolumeMuteIcon,
  'pause': PauseIcon,
  'diamond': DiamondIcon,
  'layers': LayersIcon,
  'flag': FlagIcon,
  'warning': FlagIcon,
  'information': FlagIcon,
  'log-out': LogOutIcon,
  'ellipsis': EllipsisIcon,
  'square': SquareIcon,
};

export function resolveIcon(name: string): IconShapeComponent {
  return iconRegistry[name] || FallbackIcon;
}
