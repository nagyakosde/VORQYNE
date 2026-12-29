import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import AvatarWithFrame from '@/components/AvatarWithFrame';
import { PremiumIcon } from '@/components/PremiumIcons';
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
  const label = { color: 'white', fontSize: 10, textAlign: 'center' as const };
  return (
    <View style={{ position: 'absolute', right: 12, bottom: 110, alignItems: 'center', gap: 17, zIndex: 20 }}>
      <View style={{ alignItems: 'center' }}>
        <TouchableOpacity onPress={onProfile} accessibilityRole="button" accessibilityLabel="Alkotó profilja" hitSlop={8}>
          <AvatarWithFrame size={48} uri={avatarUri} name={authorName} userId={authorId} verified={verified} />
        </TouchableOpacity>
        {showFollow && onToggleFollow && (
          <TouchableOpacity onPress={onToggleFollow} accessibilityRole="button" accessibilityLabel={following ? 'Követed' : 'Követés'} style={{ marginTop: -11, width: 20, height: 20, borderRadius: 10, backgroundColor: '#CA9721', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'white' }}>
            <Ionicons name={following ? 'checkmark' : 'add'} size={13} color="white" />
          </TouchableOpacity>
        )}
      </View>
      <TouchableOpacity onPress={onLike} accessibilityRole="button" accessibilityLabel="Kedvelés" hitSlop={8} style={{ alignItems: 'center' }}>
        <PremiumIcon name="heart" size={34} active={liked} tone="pink" />
        <Text style={label}>{likeCount}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={onComment} accessibilityRole="button" accessibilityLabel="Komment" hitSlop={8} style={{ alignItems: 'center' }}>
        <PremiumIcon name="comment" size={32} tone="purple" />
        <Text style={label}>{props.commentLabel ?? 'Komment'}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={onSave} accessibilityRole="button" accessibilityLabel="Mentés" hitSlop={8} style={{ alignItems: 'center' }}>
        <PremiumIcon name="bookmark" size={30} active={saved} tone="cyan" />
        <Text style={label}>{saved ? (props.savedLabel ?? 'Mentve') : (props.saveLabel ?? 'Mentés')}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={onShare} accessibilityRole="button" accessibilityLabel="Megosztás" hitSlop={8} style={{ alignItems: 'center' }}>
        <PremiumIcon name="share" size={32} tone="purple" />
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
          <PremiumIcon name="edit" size={32} tone="cyan" />
          <Text style={label}>Módosítás</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
