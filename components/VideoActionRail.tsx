import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import AvatarWithFrame from '@/components/AvatarWithFrame';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { VorqiAvatarView } from './VorqiAvatar';
import { C } from '@/lib/theme';

// Közös jobb oldali akciósáv feedhez és profilvideó-lejátszóhoz.
// Ákos jóváhagyott prémium ikonjai; ajándék ikon szándékosan nincs:
// ajándék csak LIVE adásban küldhető.
export type VideoActionRailProps = {
  avatarUri?: string | null;
  authorName: string;
  authorId?: string | null;
  verified?: boolean;
  liked: boolean;
  likeCount: number;
  saved: boolean;
  canEdit?: boolean;
  canOwnerDelete?: boolean;
  onOwnerDelete?: () => void;
  showFollow?: boolean;
  following?: boolean;
  commentLabel?: string;
  saveLabel?: string;
  savedLabel?: string;
  shareLabel?: string;
  onProfile: () => void;
  onToggleFollow?: () => void;
  onLike: () => void;
  onComment: () => void;
  onSave: () => void;
  onShare: () => void;
  onEdit?: () => void;
};

export function VideoActionRail(props: VideoActionRailProps) {
  const {
    avatarUri, authorName, authorId, verified, liked, likeCount, saved,
    canEdit, canOwnerDelete, onOwnerDelete, showFollow, following, onProfile, onToggleFollow,
    onLike, onComment, onSave, onShare, onEdit,
  } = props;
  const label = { color: 'white', fontSize: 11, textAlign: 'center' as const, marginTop: 3, fontWeight: '600' as const };
  return (
    <View style={{ position: 'absolute', right: 14, bottom: 104, alignItems: 'center', gap: 18, zIndex: 20 }}>
      <View style={{ alignItems: 'center' }}>
        <TouchableOpacity onPress={onProfile} accessibilityRole="button" accessibilityLabel="Alkotó profilja" hitSlop={8}>
          <AvatarWithFrame size={56} uri={avatarUri} name={authorName} userId={authorId} verified={verified} />
        </TouchableOpacity>
        {verified && !showFollow && (<View style={{ marginTop: -9, backgroundColor: '#F5C563', borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2, borderWidth: 1, borderColor: '#0D1126' }}><Text style={{ color: '#121212', fontSize: 9, fontWeight: '900' }}>♛ OWNER</Text></View>)}
        {showFollow && onToggleFollow && (
          <TouchableOpacity onPress={onToggleFollow} accessibilityRole="button" accessibilityLabel={following ? 'Követed' : 'Követés'} style={{ marginTop: -11, width: 20, height: 20, borderRadius: 10, backgroundColor: '#FF2E93', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'white' }}>
            <Ionicons name={following ? 'checkmark' : 'add'} size={13} color="white" />
          </TouchableOpacity>
        )}
      </View>
      <TouchableOpacity onPress={() => router.push('/vorqi' as any)} accessibilityRole="button" accessibilityLabel="VORQI" hitSlop={8} style={{ alignItems: 'center' }}>
        <View>
          <VorqiAvatarView state="idle" size={54} />
          <View style={{ position: 'absolute', top: -2, right: -4, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: '#9D4EDD', borderWidth: 1, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
            <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '900' }}>+1</Text>
          </View>
        </View>
        <Text style={label}>VORQI</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={onLike} accessibilityRole="button" accessibilityLabel="Kedvelés" hitSlop={8} style={{ alignItems: 'center' }}>
        <Ionicons name="heart" size={37} color={liked ? "#FF2E93" : "#FFFFFF"} />
        <Text style={label}>{likeCount}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={onComment} accessibilityRole="button" accessibilityLabel="Komment" hitSlop={8} style={{ alignItems: 'center' }}>
        <Ionicons name="chatbubble-ellipses" size={34} color="#FFFFFF" />
        <Text style={label}>{props.commentLabel ?? 'Komment'}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={onSave} accessibilityRole="button" accessibilityLabel="Mentés" hitSlop={8} style={{ alignItems: 'center' }}>
        <Ionicons name="bookmark" size={33} color={saved ? "#F5C563" : "#FFFFFF"} />
        <Text style={label}>{saved ? (props.savedLabel ?? 'Mentve') : (props.saveLabel ?? 'Mentés')}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={onShare} accessibilityRole="button" accessibilityLabel="Megosztás" hitSlop={8} style={{ alignItems: 'center' }}>
        <Ionicons name="arrow-redo" size={34} color="#FFFFFF" />
        <Text style={label}>{props.shareLabel ?? 'Megosztás'}</Text>
      </TouchableOpacity>
      {canOwnerDelete && onOwnerDelete && (
        <TouchableOpacity onPress={onOwnerDelete} accessibilityRole="button" accessibilityLabel="OWNER videó törlése mindenkinél" hitSlop={8} style={{ alignItems: 'center' }}>
          <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#7F1D1D', alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="trash-outline" size={19} color="white" />
          </View>
          <Text style={label}>Törlés</Text>
        </TouchableOpacity>
      )}
      {canEdit && onEdit && (
        <TouchableOpacity onPress={onEdit} accessibilityRole="button" accessibilityLabel="Videó módosítása" hitSlop={8} style={{ alignItems: 'center' }}>
          <Ionicons name="create-outline" size={32} color="#FFFFFF" />
          <Text style={label}>Módosítás</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
