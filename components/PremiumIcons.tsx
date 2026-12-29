import React, { useId } from 'react';
import { View, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

// Ákos jóváhagyott EGYEDI prémium ikon-készlete (2026-12-29 előnézet):
// kristálytetős ház arany íves ajtóval, iránytű jégkék pályagyűrűvel,
// grafit + arany csillagfénnyel, filmkocka arany play-jellel,
// arany galléros profil. Minden ikon saját geometria (nem Ionicons,
// nem csak színcsere): fazettás kristályformák, grafit-gyöngy-arany-jégkék.

export type PremiumIconName =
  | 'heart' | 'comment' | 'bookmark' | 'share' | 'edit' | 'search'
  | 'home' | 'compass' | 'play' | 'profile' | 'plus';

type Props = {
  name: PremiumIconName;
  size?: number;
  active?: boolean;
  tone?: 'pink' | 'cyan' | 'purple' | 'white';
};

const toneStops: Record<NonNullable<Props['tone']>, [string, string, string]> = {
  pink: ['#F0D9A0', '#D9A83C', '#8A6D2F'],
  cyan: ['#EAF6FB', '#BFE0EE', '#8FB8CC'],
  purple: ['#DFF4FC', '#7FB8CC', '#3A414D'],
  white: ['#FFFFFF', '#FAF7F0', '#E3B95C'],
};
const glassStops: [string, string, string] = ['#F0D9A0', '#C9A24B', '#8A6D2F'];
const GOLD = '#E3B95C', ICE = '#BFE0EE', GRAPHITE = '#3A414D', PEARL = '#FAF7F0';

function shape(name: string, fill: string, detail: string) {
  switch (name) {
    case 'home': // kristálytetős ház, arany íves ajtó
      return (<>
        <Path d="M24 3 46 20l-5 2.5V43a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V22.5L2 20Z" fill={fill} />
        <Path d="M24 3 46 20l-5 2.5L24 10 7 22.5 2 20Z" fill={ICE} opacity="0.75" />
        <Path d="M19 45V31a5 5 0 0 1 10 0v14Z" fill={GOLD} />
        <Circle cx="26.6" cy="38" r="1.3" fill={GRAPHITE} />
      </>);
    case 'compass': // iránytű jégkék pályagyűrűvel
      return (<>
        <Ellipse cx="24" cy="24" rx="22" ry="9" fill="none" stroke={ICE} strokeWidth="2.4" transform="rotate(-24 24 24)" />
        <Circle cx="24" cy="24" r="14.5" fill={fill} opacity="0.35" />
        <Circle cx="24" cy="24" r="14.5" fill="none" stroke={fill} strokeWidth="3" />
        <Path d="M31.5 16.5 26.8 26.8 16.5 31.5l4.7-10.3Z" fill={GOLD} />
        <Circle cx="24" cy="24" r="2.4" fill={detail} />
        <Circle cx="43" cy="15" r="2.6" fill={GOLD} />
      </>);
    case 'play': case 'film': // filmkocka arany play-jellel
      return (<>
        <Rect x="5" y="8" width="38" height="32" rx="7" fill={fill} opacity="0.4" />
        <Rect x="5" y="8" width="38" height="32" rx="7" fill="none" stroke={fill} strokeWidth="3" />
        {[13, 21, 29].map(y => <Rect key={y} x="8.5" y={y} width="4" height="5" rx="1.4" fill={ICE} />)}
        {[13, 21, 29].map(y => <Rect key={y} x="35.5" y={y} width="4" height="5" rx="1.4" fill={ICE} />)}
        <Path d="M20 16.5 33 24l-13 7.5Z" fill={GOLD} />
      </>);
    case 'profile': case 'person': // arany galléros alak
      return (<>
        <Circle cx="24" cy="14.5" r="8" fill={fill} />
        <Path d="M6 44c2-10.5 9-15.5 18-15.5S40 33.5 42 44Z" fill={fill} />
        <Path d="M15 29.5 24 38l9-8.5-3.2-1.6L24 33l-5.8-5.1Z" fill={GOLD} />
      </>);
    case 'plus': case 'add': // grafit körben arany + csillagfény
      return (<>
        <Path d="M21 10h6v11h11v6H27v11h-6V27H10v-6h11Z" fill={fill} />
        <Path d="M38 4l1.4 4.2L43.6 9.6l-4.2 1.4L38 15.2l-1.4-4.2-4.2-1.4 4.2-1.4Z" fill={GOLD} />
      </>);
    case 'logo-google': // hivatalos négy színű Google G
      return (<>
        <Path fill="#FBBC05" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
        <Path fill="#EA4335" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
        <Path fill="#34A853" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" />
        <Path fill="#4285F4" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12 0-1.386.237-2.72.671-3.961l-6.665-5.688C4.62 16.203 4 19.996 4 24c0 11.045 8.955 20 20 20 11.045 0 20-8.955 20-20 0-1.341-.138-2.65-.389-3.917z" />
      </>);
    case 'logo-apple': // valódi Apple almaforma, harapással és levéllel
      return <Path transform="scale(2)" fill={detail} d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.03 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.702" />;
    case 'logo-facebook': // Meta elsődleges: Facebook Blue kör, fehér f
      return (<>
        <Circle cx="24" cy="24" r="23" fill="#0866FF" />
        <Path transform="scale(2)" fill="#FFFFFF" d="M13.6 21.9v-8h2.7l.4-3.1h-3.1V8.8c0-.9.25-1.5 1.55-1.5h1.66V4.5c-.29-.04-1.27-.12-2.42-.12-2.4 0-4.04 1.46-4.04 4.15v2.27H7.6v3.1h2.74v8a12 12 0 0 0 3.26 0Z" />
      </>);
    case 'heart':
      return (<>
        <Path d="M24 42C10 32 4.5 24 4.5 16 4.5 9.4 9.3 4.8 15.2 4.8c3.9 0 7.3 2.4 8.8 6 1.5-3.6 4.9-6 8.8-6 5.9 0 10.7 4.6 10.7 11.2C43.5 24 38 32 24 42Z" fill={fill} />
        <Path d="M24 42C10 32 4.5 24 4.5 16c0-3 1-5.7 2.7-7.7C12 20 18 30 24 42Z" fill={ICE} opacity="0.45" />
      </>);
    case 'comment': case 'chatbubble': case 'chatbubbles':
      return (<>
        <Path d="M10 4h28a7 7 0 0 1 7 7v18a7 7 0 0 1-7 7H24l-12 9v-9h-2a7 7 0 0 1-7-7V11a7 7 0 0 1 7-7Z" fill={fill} />
        <Path d="M38 4l7 7-7 7Z" fill={GOLD} opacity="0.85" />
        <Circle cx="16" cy="20" r="2.8" fill={detail} /><Circle cx="24" cy="20" r="2.8" fill={detail} /><Circle cx="32" cy="20" r="2.8" fill={detail} />
      </>);
    case 'bookmark':
      return (<>
        <Path d="M13 3h22a2 2 0 0 1 2 2v40L24 35.5 11 45V5a2 2 0 0 1 2-2Z" fill={fill} />
        <Path d="M13 3h11v37L11 45V5a2 2 0 0 1 2-2Z" fill={ICE} opacity="0.4" />
        <Circle cx="24" cy="13" r="3" fill={GOLD} />
      </>);
    case 'share':
      return (<>
        <Path d="M36 4l10 12-10 12v-8C25 21 17 27 11.5 41c-1-15.5 7.5-27.5 24.5-29Z" fill={fill} />
        <Circle cx="12" cy="40" r="3" fill={GOLD} />
      </>);
    case 'edit': case 'create':
      return (<>
        <Rect x="5" y="13" width="30" height="30" rx="9" fill={fill} opacity="0.4" />
        <Path d="M36 3.5 44.5 12 25.5 31l-11.5 2.6L16.6 22Z" fill={fill} />
        <Path d="M32 7.5l8.5 8.5-3.6 3.6-8.5-8.5Z" fill={GOLD} />
      </>);
    case 'search':
      return (<>
        <Circle cx="20.5" cy="20.5" r="13.5" fill={ICE} opacity="0.22" />
        <Circle cx="20.5" cy="20.5" r="13.5" fill="none" stroke={fill} strokeWidth="5" />
        <Path d="M31 31 43 43" stroke={GOLD} strokeWidth="6.5" strokeLinecap="round" />
        <Path d="M14 15a8 8 0 0 1 5-4.5" stroke={PEARL} strokeWidth="3" strokeLinecap="round" fill="none" />
      </>);
    case 'chevron-back': case 'arrow-undo':
      return (<>
        <Path d="M24 3 43 24 24 45 5 24Z" fill={fill} opacity="0.35" />
        <Path d="M29 12 17 24l12 12" fill="none" stroke={fill} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </>);
    case 'chevron-forward': case 'arrow-forward': case 'return-down-forward':
      return (<>
        <Path d="M24 3 43 24 24 45 5 24Z" fill={fill} opacity="0.35" />
        <Path d="M19 12l12 12-12 12" fill="none" stroke={fill} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </>);
    case 'chevron-up': case 'arrow-up':
      return <Path d="M10 32 24 15l14 17" fill="none" stroke={fill} strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />;
    case 'arrow-down':
      return <Path d="M10 16l14 17 14-17" fill="none" stroke={fill} strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />;
    case 'close':
      return (<>
        <Circle cx="24" cy="24" r="20" fill={fill} opacity="0.3" />
        <Path d="M16 16l16 16M32 16 16 32" stroke={fill} strokeWidth="6" strokeLinecap="round" />
      </>);
    case 'checkmark': case 'checkbox':
      return (<>
        <Circle cx="24" cy="24" r="20" fill={fill} opacity="0.35" />
        <Path d="M14 25l7 7 13-15" fill="none" stroke={GOLD} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </>);
    case 'lock': case 'lock-closed':
      return (<>
        <Path d="M24 3l17 6v13c0 11-7.5 18.5-17 23C14.5 40.5 7 33 7 22V9Z" fill={fill} opacity="0.45" />
        <Rect x="14" y="21" width="20" height="16" rx="4" fill={fill} />
        <Path d="M18 21v-4a6 6 0 0 1 12 0v4" fill="none" stroke={GOLD} strokeWidth="4" />
        <Circle cx="24" cy="29" r="3" fill={detail} />
      </>);
    case 'shield': case 'shield-checkmark':
      return (<>
        <Path d="M24 3l17 6v13c0 11-7.5 18.5-17 23C14.5 40.5 7 33 7 22V9Z" fill={fill} />
        <Path d="M24 3l17 6v13c0 11-7.5 18.5-17 23Z" fill={ICE} opacity="0.35" />
        <Path d="M16 24l6 6 11-12" fill="none" stroke={detail} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </>);
    case 'eye': case 'eye-off':
      return (<>
        <Path d="M3 24c6-11 13-16 21-16s15 5 21 16c-6 11-13 16-21 16S9 35 3 24Z" fill={fill} opacity="0.45" />
        <Circle cx="24" cy="24" r="8" fill={fill} /><Circle cx="24" cy="24" r="3.4" fill={GOLD} />
        {name === 'eye-off' && <Path d="M8 40 40 8" stroke={GOLD} strokeWidth="5" strokeLinecap="round" />}
      </>);
    case 'bell': case 'notifications':
      return (<>
        <Path d="M24 5a14 14 0 0 1 14 14c0 9 3 12 5 14H5c2-2 5-5 5-14A14 14 0 0 1 24 5Z" fill={fill} />
        <Circle cx="24" cy="39" r="4.5" fill={GOLD} /><Circle cx="38" cy="10" r="4" fill={ICE} />
      </>);
    case 'mail':
      return (<>
        <Rect x="4" y="10" width="40" height="28" rx="7" fill={fill} opacity="0.45" />
        <Path d="M6 14l18 13 18-13" fill="none" stroke={GOLD} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </>);
    case 'send':
      return (<>
        <Path d="M44 4 20 44l-5-16L4 21Z" fill={fill} />
        <Path d="M44 4 15 28l9-2Z" fill={GOLD} opacity="0.9" />
      </>);
    case 'trash':
      return (<>
        <Path d="M10 14h28l-3 30a3 3 0 0 1-3 2.6H16A3 3 0 0 1 13 44Z" fill={fill} opacity="0.55" />
        <Rect x="6" y="9" width="36" height="5" rx="2.5" fill={fill} />
        <Rect x="18" y="4" width="12" height="5" rx="2.5" fill={GOLD} />
        <Path d="M19 21v16M29 21v16" stroke={detail} strokeWidth="3.4" strokeLinecap="round" />
      </>);
    case 'settings': case 'options':
      return (<>
        <Circle cx="24" cy="24" r="9" fill={fill} /><Circle cx="24" cy="24" r="3.6" fill={GOLD} />
        {[0, 60, 120, 180, 240, 300].map(a => <Rect key={a} x="21" y="3" width="6" height="11" rx="3" fill={fill} transform={`rotate(${a} 24 24)`} />)}
      </>);
    case 'image': case 'images': case 'camera':
      return (<>
        <Rect x="4" y="9" width="40" height="31" rx="8" fill={fill} opacity="0.45" />
        <Circle cx="16" cy="19" r="4" fill={GOLD} />
        <Path d="M6 38l12-13 8 8 6-6 10 11Z" fill={fill} />
      </>);
    case 'videocam': case 'videocam-off':
      return (<>
        <Rect x="4" y="13" width="28" height="23" rx="7" fill={fill} />
        <Path d="M32 21l12-7v21l-12-7Z" fill={GOLD} />
        <Circle cx="15" cy="24.5" r="5" fill={detail} />
        {name === 'videocam-off' && <Path d="M7 41 41 7" stroke={ICE} strokeWidth="5" strokeLinecap="round" />}
      </>);
    case 'radio': case 'pulse': // LIVE gyűrűk
      return (<>
        <Circle cx="24" cy="24" r="6" fill={GOLD} />
        <Path d="M13 13a15.5 15.5 0 0 0 0 22M35 13a15.5 15.5 0 0 1 0 22" fill="none" stroke={fill} strokeWidth="4.5" strokeLinecap="round" />
        <Path d="M7 7a24 24 0 0 0 0 34M41 7a24 24 0 0 1 0 34" fill="none" stroke={ICE} strokeWidth="4" strokeLinecap="round" opacity="0.8" />
      </>);
    case 'gift':
      return (<>
        <Rect x="7" y="19" width="34" height="25" rx="4" fill={fill} opacity="0.55" />
        <Rect x="4" y="12" width="40" height="9" rx="4" fill={fill} />
        <Rect x="21" y="12" width="6" height="32" fill={GOLD} />
        <Path d="M24 12c-8 1-11-8-5-10 5-1.6 6 6 5 10Zm0 0c8 1 11-8 5-10-5-1.6-6 6-5 10Z" fill={ICE} />
      </>);
    case 'wallet': case 'cash': case 'receipt':
      return (<>
        <Rect x="4" y="11" width="40" height="27" rx="8" fill={fill} opacity="0.5" />
        <Path d="M4 19h40" stroke={ICE} strokeWidth="3" />
        <Circle cx="35" cy="29" r="4.6" fill={GOLD} />
      </>);
    case 'sparkles': case 'flash': case 'flame':
      return (<>
        <Path d="M24 3l4.5 15L44 22.5 28.5 27 24 43l-4.5-16L4 22.5 19.5 18Z" fill={fill} />
        <Circle cx="39" cy="8" r="3" fill={GOLD} /><Circle cx="8" cy="38" r="2.6" fill={ICE} />
      </>);
    case 'trophy':
      return (<>
        <Path d="M13 5h22v12a11 11 0 0 1-22 0Z" fill={GOLD} />
        <Path d="M13 9H6a7 7 0 0 0 8 8M35 9h7a7 7 0 0 1-8 8" fill="none" stroke={fill} strokeWidth="4" />
        <Rect x="21" y="27" width="6" height="9" fill={fill} /><Rect x="14" y="36" width="20" height="6" rx="3" fill={fill} />
      </>);
    case 'music': case 'musical-notes':
      return (<>
        <Path d="M19 38V10l22-5v26" fill="none" stroke={fill} strokeWidth="5" strokeLinejoin="round" />
        <Circle cx="13" cy="38" r="7" fill={GOLD} /><Circle cx="35" cy="31" r="7" fill={ICE} />
      </>);
    case 'menu':
      return (<>
        <Rect x="6" y="11" width="36" height="6" rx="3" fill={fill} />
        <Rect x="12" y="21" width="30" height="6" rx="3" fill={GOLD} />
        <Rect x="6" y="31" width="36" height="6" rx="3" fill={fill} />
      </>);
    case 'grid':
      return (<>
        <Rect x="6" y="6" width="16" height="16" rx="5" fill={fill} /><Rect x="26" y="6" width="16" height="16" rx="5" fill={GOLD} />
        <Rect x="6" y="26" width="16" height="16" rx="5" fill={ICE} /><Rect x="26" y="26" width="16" height="16" rx="5" fill={fill} opacity="0.65" />
      </>);
    case 'repeat':
      return (<>
        <Path d="M36 12a15 15 0 1 0 4 13" fill="none" stroke={fill} strokeWidth="5" strokeLinecap="round" />
        <Path d="M41 4v11H30Z" fill={GOLD} />
      </>);
    case 'people': case 'person-add':
      return (<>
        <Circle cx="18" cy="16" r="7.5" fill={fill} />
        <Path d="M3 42c1.6-9.5 7.5-14 15-14s13.4 4.5 15 14Z" fill={fill} />
        <Circle cx="35" cy="18" r="6" fill={GOLD} />
        <Path d="M31 31c6 .8 10.4 4.6 12 11h-9" fill={GOLD} opacity="0.8" />
      </>);
    case 'globe': case 'earth':
      return (<>
        <Circle cx="24" cy="24" r="19" fill={ICE} opacity="0.3" />
        <Circle cx="24" cy="24" r="19" fill="none" stroke={fill} strokeWidth="3.4" />
        <Ellipse cx="24" cy="24" rx="9" ry="19" fill="none" stroke={GOLD} strokeWidth="3" />
        <Path d="M6 19h36M6 30h36" stroke={fill} strokeWidth="3" />
      </>);
    case 'document': case 'folder':
      return (<>
        <Path d="M12 3h16l10 10v32a2 2 0 0 1-2 2H12a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" fill={fill} opacity="0.5" />
        <Path d="M28 3v10h10Z" fill={GOLD} />
        <Path d="M16 24h16M16 32h16" stroke={detail} strokeWidth="3.6" strokeLinecap="round" />
      </>);
    case 'bag': case 'pricetag':
      return (<>
        <Path d="M9 16h30l-3 27a3 3 0 0 1-3 2.6H15A3 3 0 0 1 12 43Z" fill={fill} opacity="0.55" />
        <Path d="M17 16v-3a7 7 0 0 1 14 0v3" fill="none" stroke={GOLD} strokeWidth="4.5" />
      </>);
    case 'stats': case 'bar-chart': case 'analytics':
      return (<>
        <Rect x="7" y="26" width="8" height="16" rx="3" fill={ICE} />
        <Rect x="20" y="16" width="8" height="26" rx="3" fill={fill} />
        <Rect x="33" y="6" width="8" height="36" rx="3" fill={GOLD} />
      </>);
    case 'cloud-upload':
      return (<>
        <Path d="M15 40a10 10 0 0 1-1-20 14 14 0 0 1 27 3 9 9 0 0 1-2 17Z" fill={fill} opacity="0.5" />
        <Path d="M24 42V24M16 31l8-8 8 8" fill="none" stroke={GOLD} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </>);
    case 'volume': case 'volume-high':
      return (<>
        <Path d="M6 19h9l14-12v34L15 29H6Z" fill={fill} />
        <Path d="M35 16a12 12 0 0 1 0 16M40 11a19 19 0 0 1 0 26" fill="none" stroke={GOLD} strokeWidth="4.4" strokeLinecap="round" />
      </>);
    case 'volume-mute':
      return (<>
        <Path d="M6 19h9l14-12v34L15 29H6Z" fill={fill} />
        <Path d="M35 18l11 12M46 18 35 30" stroke={GOLD} strokeWidth="4.6" strokeLinecap="round" />
      </>);
    case 'pause':
      return (<><Rect x="13" y="8" width="8" height="32" rx="4" fill={fill} /><Rect x="27" y="8" width="8" height="32" rx="4" fill={GOLD} /></>);
    case 'diamond':
      return (<>
        <Path d="M14 6h20l9 13-19 24L5 19Z" fill={ICE} opacity="0.55" />
        <Path d="M5 19h38M14 6l10 37L34 6M14 6l5 13 5-13 5 13 5-13" fill="none" stroke={fill} strokeWidth="2.8" strokeLinejoin="round" />
      </>);
    case 'layers':
      return (<>
        <Path d="M24 5 45 16 24 27 3 16Z" fill={GOLD} />
        <Path d="M6 26l18 9 18-9M6 35l18 9 18-9" fill="none" stroke={fill} strokeWidth="4.4" strokeLinejoin="round" />
      </>);
    case 'flag':
      return (<>
        <Path d="M12 45V5" stroke={fill} strokeWidth="5" strokeLinecap="round" />
        <Path d="M12 6c8-4 14 4 24 0v16c-10 4-16-4-24 0Z" fill={GOLD} />
      </>);
    case 'log-out':
      return (<>
        <Path d="M28 6H12a4 4 0 0 0-4 4v28a4 4 0 0 0 4 4h16" fill="none" stroke={fill} strokeWidth="5" strokeLinecap="round" />
        <Path d="M20 24h22M34 15l9 9-9 9" fill="none" stroke={GOLD} strokeWidth="5.4" strokeLinecap="round" strokeLinejoin="round" />
      </>);
    case 'ellipsis':
      return (<><Circle cx="10" cy="24" r="5" fill={fill} /><Circle cx="24" cy="24" r="5" fill={GOLD} /><Circle cx="38" cy="24" r="5" fill={ICE} /></>);
    case 'square':
      return <Rect x="8" y="8" width="32" height="32" rx="9" fill={fill} opacity="0.6" />;
    case 'language':
      return (<>
        <Circle cx="20" cy="20" r="14" fill={ICE} opacity="0.3" />
        <Circle cx="20" cy="20" r="14" fill="none" stroke={fill} strokeWidth="3.4" />
        <Ellipse cx="20" cy="20" rx="6.5" ry="14" fill="none" stroke={GOLD} strokeWidth="2.8" />
        <Path d="M7 15h26M7 25h26" stroke={fill} strokeWidth="2.8" />
        <Path d="M31 31h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-6l-5 4v-4h-1a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z" fill={GOLD} />
      </>);
    case 'help':
      return (<>
        <Path d="M24 3l15 12-15 30L9 15Z" fill={fill} opacity="0.45" />
        <Path d="M18.5 17a5.8 5.8 0 1 1 8.6 5c-2 .9-3.1 2-3.1 4.2" fill="none" stroke={GOLD} strokeWidth="4.6" strokeLinecap="round" />
        <Circle cx="24" cy="34.5" r="3" fill={detail} />
      </>);
    case 'information':
      return (<>
        <Circle cx="24" cy="24" r="20" fill={fill} opacity="0.4" />
        <Circle cx="24" cy="24" r="20" fill="none" stroke={fill} strokeWidth="3.4" />
        <Circle cx="24" cy="14.5" r="3.2" fill={GOLD} />
        <Rect x="21.4" y="21" width="5.2" height="14" rx="2.6" fill={GOLD} />
      </>);
    case 'warning':
      return (<>
        <Path d="M24 5 45 41a3 3 0 0 1-2.6 4.5H5.6A3 3 0 0 1 3 41Z" fill={GOLD} />
        <Rect x="21.6" y="19" width="4.8" height="13" rx="2.4" fill={GRAPHITE} />
        <Circle cx="24" cy="38" r="2.8" fill={GRAPHITE} />
      </>);
    case 'shirt':
      return (<>
        <Path d="M17 6 5 13l5 10 5-2.5V43a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V20.5L38 23l5-10-12-7a7 7 0 0 1-14 0Z" fill={fill} />
        <Path d="M17 6a7 7 0 0 0 14 0l-2.2-1.4a5.4 5.4 0 0 1-9.6 0Z" fill={GOLD} />
        <Path d="M24 22l2.2 4.4 4.8.7-3.5 3.4.8 4.8L24 33l-4.3 2.3.8-4.8-3.5-3.4 4.8-.7Z" fill={ICE} />
      </>);
    case 'footsteps': case 'shoe':
      return (<>
        <Path d="M5 33c8 0 12-3 17-7l6 4c5 3 10 4 15 4v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3Z" fill={fill} />
        <Path d="M5 37h38" stroke={GOLD} strokeWidth="4" />
        <Path d="M24 24l4-6M30 27l4-6" stroke={ICE} strokeWidth="3.6" strokeLinecap="round" />
      </>);
    case 'sunny':
      return (<>
        <Circle cx="24" cy="24" r="10" fill={GOLD} />
        {[0,45,90,135,180,225,270,315].map(a => <Rect key={a} x="22.4" y="3" width="3.2" height="9" rx="1.6" fill={fill} transform={`rotate(${a} 24 24)`} />)}
      </>);
    case 'radio-on':
      return (<><Circle cx="24" cy="24" r="18" fill="none" stroke={fill} strokeWidth="4.4" /><Circle cx="24" cy="24" r="9" fill={GOLD} /></>);
    case 'radio-off':
      return (<><Circle cx="24" cy="24" r="18" fill={fill} opacity="0.18" /><Circle cx="24" cy="24" r="18" fill="none" stroke={fill} strokeWidth="4.4" /></>);
    case 'hammer':
      return (<>
        <Path d="M28 4h13a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-6l-7-7Z" fill={fill} />
        <Path d="M27 13 8 36a5 5 0 0 0 7 7l19-23Z" fill={GOLD} />
      </>);
    case 'shuffle':
      return (<>
        <Path d="M6 14h9c9 0 12 20 21 20h6M6 34h9c4.5 0 7.5-5 10.5-10" fill="none" stroke={fill} strokeWidth="4.6" strokeLinecap="round" />
        <Path d="M36 8l7 6-7 6M36 28l7 6-7 6" fill="none" stroke={GOLD} strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
      </>);
    case 'time': case 'clock':
      return (<>
        <Circle cx="24" cy="26" r="17" fill={fill} opacity="0.4" />
        <Circle cx="24" cy="26" r="17" fill="none" stroke={fill} strokeWidth="3.6" />
        <Path d="M24 16v10l7 5" fill="none" stroke={GOLD} strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M17 4h14M24 4v5" stroke={GOLD} strokeWidth="4.4" strokeLinecap="round" />
      </>);
    case 'mic':
      return (<>
        <Rect x="18" y="4" width="12" height="24" rx="6" fill={fill} />
        <Path d="M11 22a13 13 0 0 0 26 0M24 35v8M15 44h18" fill="none" stroke={GOLD} strokeWidth="4.4" strokeLinecap="round" />
      </>);
    case 'cart':
      return (<>
        <Path d="M4 7h6l5 27h25l5-19H12" fill="none" stroke={fill} strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
        <Circle cx="18" cy="42" r="3.6" fill={GOLD} /><Circle cx="37" cy="42" r="3.6" fill={GOLD} />
      </>);
    case 'brain':
      return (<>
        <Path d="M24 8a9 9 0 0 0-16 5 10 10 0 0 0 2 19 9 9 0 0 0 14 6Z" fill={fill} opacity="0.55" />
        <Path d="M24 8a9 9 0 0 1 16 5 10 10 0 0 1-2 19 9 9 0 0 1-14 6Z" fill={ICE} opacity="0.55" />
        <Path d="M24 8v30" stroke={GOLD} strokeWidth="3.4" />
      </>);
    case 'rocket':
      return (<>
        <Path d="M24 3c7 6 10 14 10 24l-10 8-10-8c0-10 3-18 10-24Z" fill={fill} />
        <Circle cx="24" cy="18" r="5" fill={ICE} />
        <Path d="M14 27l-7 11 9-3M34 27l7 11-9-3M20 37c1 4 7 4 8 0l-4 8Z" fill={GOLD} />
      </>);
    case 'camera-reverse':
      return (<>
        <Rect x="4" y="12" width="40" height="28" rx="8" fill={fill} opacity="0.5" />
        <Circle cx="24" cy="26" r="8" fill={fill} /><Circle cx="24" cy="26" r="3.4" fill={GOLD} />
        <Path d="M33 6a11 11 0 0 1 9 7M15 6a11 11 0 0 0-9 7" fill="none" stroke={GOLD} strokeWidth="3.6" strokeLinecap="round" />
      </>);
    case 'stop':
      return (<>
        <Circle cx="24" cy="24" r="20" fill={fill} opacity="0.35" />
        <Rect x="15" y="15" width="18" height="18" rx="4" fill={GOLD} />
      </>);
    default:
      return (<>
        <Path d="M24 3l4.5 15L44 22.5 28.5 27 24 43l-4.5-16L4 22.5 19.5 18Z" fill={fill} />
        <Circle cx="39" cy="8" r="3" fill={GOLD} />
      </>);
  }
}

function normalize(name: string): string {
  const n = name.replace(/-outline$/, '').replace(/-circle$/, '');
  const map: Record<string, string> = {
    'chatbubble-ellipses': 'comment', chatbubbles: 'comment', create: 'edit',
    notifications: 'bell', 'mail-unread': 'mail', 'share-social': 'share',
    'shield-checkmark': 'shield', 'person-circle': 'profile', 'person-add': 'people',
    'musical-notes': 'music', 'stats-chart': 'stats', 'bar-chart': 'stats',
    analytics: 'stats', 'document-text': 'document', 'folder-open': 'folder',
    'information-circle': 'information', 'ellipsis-horizontal': 'ellipsis',
    'radio-button-on': 'radio-on', 'radio-button-off': 'radio-off', 'bag-handle': 'bag',
    'help-circle': 'help', check: 'checkmark', language: 'language', sunny: 'sunny', shirt: 'shirt', footsteps: 'footsteps',
    'arrow-up-right-box': 'share', 'arrow-forward-circle': 'chevron-forward',
    'checkmark-done': 'checkmark', 'add-circle': 'plus', film: 'play',
    'play-circle': 'play', images: 'image', 'volume-high': 'volume',
    
  };
  return map[n] || n;
}

export function PremiumIcon({ name, size = 30, active = false, tone = 'pink' }: Props) {
  const rawId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const gradId = `pi${rawId}`, haloId = `ph${rawId}`;
  const stops = active || tone === 'white' || name === 'heart' ? toneStops[tone] : glassStops;
  return (
    <View pointerEvents="none" style={{ width: size, height: size, shadowColor: active ? stops[1] : '#C9A24B', shadowOpacity: active ? 0.75 : 0.45, shadowRadius: 7, shadowOffset: { width: 0, height: 0 } }}>
      <Svg width={size} height={size} viewBox="0 0 48 48">
        <Defs>
          <LinearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={stops[0]} /><Stop offset="0.55" stopColor={stops[1]} /><Stop offset="1" stopColor={stops[2]} />
          </LinearGradient>
          <RadialGradient id={haloId} cx="0.5" cy="0.5" r="0.5">
            <Stop offset="0" stopColor={stops[1]} stopOpacity={active ? 0.5 : 0.3} /><Stop offset="1" stopColor={stops[1]} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Circle cx="24" cy="24" r="23" fill={`url(#${haloId})`} />
        <G opacity={active || tone === 'white' ? 1 : 0.92}>{shape(name, `url(#${gradId})`, '#FFFFFF')}</G>
        <Ellipse cx="17" cy="12" rx="9" ry="5" fill="#FFFFFF" opacity={name === 'search' ? 0.25 : 0.32} transform="rotate(-24 17 12)" />
      </Svg>
    </View>
  );
}

// Drop-in csere az Ionicons helyett: minden régi ikonnév saját prémium
// geometriát kap, grafit-arany-jégkék gradienssel.
export function PremiumIonicon({ name, size = 24, color, style, onPress }: { name: string; size?: number; color?: string; style?: ViewStyle; onPress?: () => void }) {
  const rawId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const gradId = `px${rawId}`;
  const key = normalize(String(name || 'sparkles'));
  const stops: [string, string, string] = color === '#FFFFFF' || color === 'white'
    ? ['#FFFFFF', '#F0D9A0', '#D9A83C'] : ['#F0D9A0', '#C9A24B', '#8A6D2F'];
  return (
    <View pointerEvents={onPress ? 'auto' : 'none'} onTouchEnd={onPress} style={[{ width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox="0 0 48 48">
        <Defs>
          <LinearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={stops[0]} /><Stop offset="0.55" stopColor={stops[1]} /><Stop offset="1" stopColor={stops[2]} />
          </LinearGradient>
        </Defs>
        {shape(key, `url(#${gradId})`, color === '#FFFFFF' || color === 'white' ? '#FFFFFF' : '#23272F')}
      </Svg>
    </View>
  );
}
