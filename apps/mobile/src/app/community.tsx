import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Alert,
  Share,
  Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import {
  Heart,
  MessageCircle,
  Send,
  Plus,
  X,
  Fish,
  Lightbulb,
  Ruler,
  Weight,
  MapPin,
  Users,
  ChevronDown,
  Share2,
  Mail,
  MoreVertical,
} from 'lucide-react-native';
import { formatDistanceToNow } from 'date-fns';
import { useTheme } from '@/utils/useTheme';
import { useAuth } from '@/utils/auth/useAuth';
import LogoBadge from '@/components/LogoBadge';
import { AnimatedFishOverlay } from '@/components/CoralBackground';

const UNDERWATER_BG = require('../../assets/images/underwater-reef.jpg');
const BASE = process.env.EXPO_PUBLIC_APP_URL ?? '';
const FB_PAGE_URL = 'https://www.facebook.com/profile.php?id=61593363863160';

type Tab = 'catches' | 'tips';

type FeedItem = {
  id: number;
  type: 'catch' | 'tip';
  user_id: string;
  display_name: string;
  avatar_url?: string;
  body?: string;
  species?: string;
  estimated_length_in?: string;
  estimated_weight_lb?: string;
  location_name?: string;
  water_type?: string;
  image_url?: string;
  created_at: string;
  like_count: number;
  comment_count: number;
  viewer_liked: boolean;
};

type Comment = {
  id: number;
  user_id: string;
  display_name: string;
  body: string;
  created_at: string;
};

// ── Avatar bubble ─────────────────────────────────────────────────────────────
function AvatarBubble({
  name,
  url,
  size = 38,
  colors,
}: {
  name: string;
  url?: string;
  size?: number;
  colors: any;
}) {
  if (url) {
    return (
      <Image
        source={{ uri: url }}
        style={{ width: size, height: size, borderRadius: size / 2 }}
        contentFit="cover"
      />
    );
  }
  const initials = (name || 'A')[0].toUpperCase();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.teal + '33',
        borderWidth: 1.5,
        borderColor: colors.teal + '66',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ color: colors.teal, fontSize: size * 0.4, fontWeight: '800' }}>
        {initials}
      </Text>
    </View>
  );
}

// ── Animated heart ────────────────────────────────────────────────────────────
function LikeButton({
  liked,
  count,
  onPress,
  colors,
}: {
  liked: boolean;
  count: number;
  onPress: () => void;
  colors: any;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    Animated.sequence([
      Animated.spring(scale, { toValue: 1.4, useNativeDriver: true, speed: 30 }),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 30 }),
    ]).start();
    onPress();
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}
      activeOpacity={0.8}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <Heart
          size={18}
          color={liked ? '#F87171' : colors.textMuted}
          fill={liked ? '#F87171' : 'transparent'}
        />
      </Animated.View>
      <Text
        style={{ fontSize: 13, color: liked ? '#F87171' : colors.textMuted, fontWeight: '600' }}
      >
        {count}
      </Text>
    </TouchableOpacity>
  );
}

// ── Share helper ──────────────────────────────────────────────────────────────
async function shareCommunityItem(item: FeedItem) {
  try {
    let message = '';
    if (item.type === 'catch') {
      const details = [
        item.species,
        item.estimated_weight_lb ? `${item.estimated_weight_lb} lbs` : null,
        item.estimated_length_in ? `${item.estimated_length_in}"` : null,
        item.location_name ? `📍 ${item.location_name}` : null,
      ]
        .filter(Boolean)
        .join(' · ');
      message =
        `🎣 ${item.display_name} caught a ${item.species}!\n${details}\n\n` +
        `Logged on Reel-Smart — the ultimate fishing companion.\n` +
        `Follow us on Facebook: ${FB_PAGE_URL}`;
    } else {
      message =
        `💡 Fishing tip from ${item.display_name}:\n\n"${item.body}"\n\n` +
        `Shared on Reel-Smart — the ultimate fishing companion.\n` +
        `Follow us on Facebook: ${FB_PAGE_URL}`;
    }
    await Share.share({ message, title: 'Reel-Smart Community' });
  } catch (e) {
    console.error(e);
  }
}

// ── Catch card ────────────────────────────────────────────────────────────────
function CatchCard({
  item,
  onLike,
  onComment,
  colors,
  isDark,
  currentUserId,
  onRefresh,
}: {
  item: FeedItem;
  onLike: (item: FeedItem) => void;
  onComment: (item: FeedItem) => void;
  colors: any;
  isDark: boolean;
  currentUserId: string | null;
  onRefresh?: () => void;
}) {
  const isSalt = item.water_type === 'Saltwater';
  return (
    <View
      style={{
        backgroundColor: isDark ? 'rgba(6,14,32,0.85)' : 'rgba(255,255,255,0.92)',
        borderRadius: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: isDark ? 'rgba(45,212,191,0.15)' : 'rgba(13,148,136,0.2)',
        overflow: 'hidden',
      }}
    >
      {/* Author row */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          padding: 14,
          gap: 10,
        }}
      >
        <AvatarBubble name={item.display_name} url={item.avatar_url} colors={colors} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: isDark ? '#FFF' : '#0A1628' }}>
            {item.display_name}
          </Text>
          <Text style={{ fontSize: 11, color: isDark ? '#94A3B8' : '#64748B', marginTop: 1 }}>
            {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
          </Text>
        </View>
        {/* Report/Block menu — only show for other users' content */}
        {item.user_id !== currentUserId && (
          <TouchableOpacity
            onPress={() =>
              showContentMenu(
                item.id,
                'catch',
                item.user_id,
                item.display_name,
                currentUserId,
                onRefresh
              )
            }
            style={{ padding: 4 }}
          >
            <MoreVertical size={20} color={isDark ? '#94A3B8' : '#64748B'} />
          </TouchableOpacity>
        )}
      </View>

      {/* Photo */}
      {item.image_url ? (
        <Image
          source={{ uri: item.image_url }}
          style={{ width: '100%', height: 220 }}
          contentFit="cover"
        />
      ) : null}

      {/* Species + stats */}
      <View
        style={{
          padding: 12,
          borderTopWidth: 1,
          borderColor: colors.cardBorder,
          backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(13,148,136,0.03)',
        }}
      >
        <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>{item.species}</Text>
        <View style={{ flexDirection: 'row', gap: 12, marginTop: 4, flexWrap: 'wrap' }}>
          {item.estimated_length_in ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
              <Ruler size={12} color={colors.teal} />
              <Text style={{ fontSize: 12, color: colors.textMuted }}>
                {item.estimated_length_in}"
              </Text>
            </View>
          ) : null}
          {item.estimated_weight_lb ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
              <Weight size={12} color={colors.teal} />
              <Text style={{ fontSize: 12, color: colors.textMuted }}>
                {item.estimated_weight_lb} lb
              </Text>
            </View>
          ) : null}
          {item.location_name ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
              <MapPin size={12} color={colors.teal} />
              <Text style={{ fontSize: 12, color: colors.textMuted }} numberOfLines={1}>
                {item.location_name}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* Engagement row */}
      <View
        style={{
          flexDirection: 'row',
          paddingHorizontal: 14,
          paddingVertical: 10,
          gap: 20,
          borderTopWidth: 1,
          borderColor: colors.cardBorder,
        }}
      >
        <LikeButton
          liked={item.viewer_liked}
          count={item.like_count}
          onPress={() => onLike(item)}
          colors={colors}
        />
        <TouchableOpacity
          onPress={() => onComment(item)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}
        >
          <MessageCircle size={18} color={colors.textMuted} />
          <Text style={{ fontSize: 13, color: colors.textMuted, fontWeight: '600' }}>
            {item.comment_count}
          </Text>
        </TouchableOpacity>
        {/* Share button */}
        <TouchableOpacity
          onPress={() => shareCommunityItem(item)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginLeft: 'auto' }}
          activeOpacity={0.7}
        >
          <Share2 size={16} color={colors.textMuted} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ── Tip card ──────────────────────────────────────────────────────────────────
function TipCard({
  item,
  onLike,
  onComment,
  colors,
  isDark,
  currentUserId,
  onRefresh,
}: {
  item: FeedItem;
  onLike: (item: FeedItem) => void;
  onComment: (item: FeedItem) => void;
  colors: any;
  isDark: boolean;
  currentUserId: string | null;
  onRefresh?: () => void;
}) {
  return (
    <View
      style={{
        backgroundColor: isDark ? 'rgba(6,14,32,0.85)' : 'rgba(255,255,255,0.92)',
        borderRadius: 16,
        marginBottom: 16,
        padding: 14,
        borderWidth: 1,
        borderColor: isDark ? 'rgba(45,212,191,0.15)' : 'rgba(13,148,136,0.2)',
      }}
    >
      {/* Header */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 }}>
        <Lightbulb size={20} color={colors.yellow} />
        <Text style={{ fontSize: 13, fontWeight: '700', color: colors.yellow }}>FISHING TIP</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <AvatarBubble name={item.display_name} url={item.avatar_url} size={32} colors={colors} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: isDark ? '#FFF' : '#0A1628' }}>
            {item.display_name}
          </Text>
          <Text style={{ fontSize: 10, color: isDark ? '#94A3B8' : '#64748B' }}>
            {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
          </Text>
        </View>
        {/* Report/Block menu — only show for other users' content */}
        {item.user_id !== currentUserId && (
          <TouchableOpacity
            onPress={() =>
              showContentMenu(
                item.id,
                'tip',
                item.user_id,
                item.display_name,
                currentUserId,
                onRefresh
              )
            }
            style={{ padding: 4 }}
          >
            <MoreVertical size={20} color={isDark ? '#94A3B8' : '#64748B'} />
          </TouchableOpacity>
        )}
      </View>

      {/* Body */}
      <Text
        style={{
          fontSize: 14,
          color: colors.text,
          lineHeight: 21,
          paddingHorizontal: 14,
          paddingBottom: 12,
        }}
      >
        {item.body}
      </Text>

      {/* Engagement row */}
      <View
        style={{
          flexDirection: 'row',
          paddingHorizontal: 14,
          paddingVertical: 10,
          gap: 20,
          borderTopWidth: 1,
          borderColor: colors.cardBorder,
          backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(13,148,136,0.03)',
        }}
      >
        <LikeButton
          liked={item.viewer_liked}
          count={item.like_count}
          onPress={() => onLike(item)}
          colors={colors}
        />
        <TouchableOpacity
          onPress={() => onComment(item)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}
        >
          <MessageCircle size={18} color={colors.textMuted} />
          <Text style={{ fontSize: 13, color: colors.textMuted, fontWeight: '600' }}>
            {item.comment_count}
          </Text>
        </TouchableOpacity>
        {/* Share button */}
        <TouchableOpacity
          onPress={() => shareCommunityItem(item)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginLeft: 'auto' }}
          activeOpacity={0.7}
        >
          <Share2 size={16} color={colors.textMuted} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ── Comment bottom sheet ──────────────────────────────────────────────────────
function CommentSheet({
  visible,
  item,
  onClose,
  onCommentPosted,
  currentUserId,
  currentUserName,
  colors,
  isDark,
}: {
  visible: boolean;
  item: FeedItem | null;
  onClose: () => void;
  onCommentPosted: (item: FeedItem) => void;
  currentUserId: string | null;
  currentUserName: string;
  colors: any;
  isDark: boolean;
}) {
  const insets = useSafeAreaInsets();
  const [comments, setComments] = useState<Comment[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [draft, setDraft] = useState('');
  const [posting, setPosting] = useState(false);
  const inputRef = useRef<TextInput>(null);

  const load = useCallback(async () => {
    if (!item) return;
    setLoadingComments(true);
    try {
      const res = await fetch(`${BASE}/api/community/comments?type=${item.type}&id=${item.id}`);
      if (res.ok) setComments(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingComments(false);
    }
  }, [item]);

  React.useEffect(() => {
    if (visible && item) {
      setComments([]);
      setDraft('');
      load();
    }
  }, [visible, item, load]);

  const handlePost = async () => {
    if (!draft.trim() || !item || !currentUserId) return;
    setPosting(true);
    try {
      const res = await fetch(`${BASE}/api/community/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: item.type,
          id: item.id,
          body: draft.trim(),
          displayName: currentUserName,
        }),
      });
      if (res.ok) {
        const newComment = await res.json();
        setComments((prev) => [...prev, newComment]);
        setDraft('');
        inputRef.current?.blur();
        onCommentPosted(item);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setPosting(false);
    }
  };

  if (!item) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: isDark ? 'rgba(4,11,28,0.75)' : 'rgba(15,23,42,0.45)',
          justifyContent: 'flex-end',
        }}
      >
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View
            style={{
              backgroundColor: isDark ? '#0A1628' : '#FFFFFF',
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              borderWidth: 1,
              borderColor: colors.cardBorder,
              maxHeight: '85%',
            }}
          >
            {/* Handle */}
            <View style={{ alignItems: 'center', paddingTop: 12, paddingBottom: 6 }}>
              <View
                style={{
                  width: 38,
                  height: 4,
                  borderRadius: 2,
                  backgroundColor: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.15)',
                }}
              />
            </View>
            {/* Header */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 16,
                paddingBottom: 12,
                borderBottomWidth: 1,
                borderColor: colors.cardBorder,
              }}
            >
              <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>Comments</Text>
              <TouchableOpacity
                onPress={onClose}
                style={{
                  backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.07)',
                  borderRadius: 999,
                  padding: 6,
                  borderWidth: 1,
                  borderColor: colors.cardBorder,
                }}
              >
                <X size={16} color={colors.text} />
              </TouchableOpacity>
            </View>

            {/* List */}
            <ScrollView
              style={{ maxHeight: 340 }}
              contentContainerStyle={{ padding: 16, gap: 12, flexGrow: 1 }}
            >
              {loadingComments ? (
                <ActivityIndicator color={colors.teal} style={{ marginTop: 24 }} />
              ) : comments.length === 0 ? (
                <View style={{ alignItems: 'center', paddingVertical: 32 }}>
                  <MessageCircle size={32} color={colors.textMuted} />
                  <Text
                    style={{
                      color: colors.textMuted,
                      marginTop: 10,
                      fontSize: 13,
                      fontWeight: '600',
                    }}
                  >
                    No comments yet. Be the first!
                  </Text>
                </View>
              ) : (
                comments.map((c) => (
                  <View key={c.id} style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
                    <AvatarBubble name={c.display_name} url={undefined} size={32} colors={colors} />
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text
                          style={{
                            fontSize: 13,
                            fontWeight: '700',
                            color: isDark ? '#FFF' : '#0A1628',
                          }}
                        >
                          {c.display_name}
                        </Text>
                        <Text style={{ fontSize: 10, color: isDark ? '#94A3B8' : '#64748B' }}>
                          {formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}
                        </Text>
                        {/* Report/Block menu for comments — only show for other users' comments */}
                        {c.user_id !== currentUserId && (
                          <TouchableOpacity
                            onPress={() =>
                              showContentMenu(
                                c.id,
                                'comment',
                                c.user_id,
                                c.display_name,
                                currentUserId,
                                () => {
                                  // Refresh comments after blocking
                                  load();
                                }
                              )
                            }
                            style={{ padding: 2, marginLeft: 'auto' }}
                          >
                            <MoreVertical size={16} color={isDark ? '#94A3B8' : '#64748B'} />
                          </TouchableOpacity>
                        )}
                      </View>
                      <Text
                        style={{
                          fontSize: 13,
                          color: isDark ? '#E2E8F0' : '#1E293B',
                          marginTop: 4,
                          lineHeight: 18,
                        }}
                      >
                        {c.body}
                      </Text>
                    </View>
                  </View>
                ))
              )}
            </ScrollView>

            {/* Compose */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                paddingHorizontal: 14,
                paddingTop: 10,
                paddingBottom: insets.bottom + 12,
                borderTopWidth: 1,
                borderColor: colors.cardBorder,
              }}
            >
              {currentUserId ? (
                <>
                  <TextInput
                    ref={inputRef}
                    value={draft}
                    onChangeText={setDraft}
                    placeholder="Add a comment…"
                    placeholderTextColor={colors.textMuted}
                    style={{
                      flex: 1,
                      backgroundColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(13,148,136,0.06)',
                      borderRadius: 20,
                      paddingHorizontal: 14,
                      paddingVertical: 9,
                      fontSize: 14,
                      color: colors.text,
                      borderWidth: 1,
                      borderColor: colors.cardBorder,
                    }}
                    maxLength={500}
                    multiline
                    returnKeyType="send"
                    blurOnSubmit
                    onSubmitEditing={handlePost}
                  />
                  <TouchableOpacity
                    onPress={handlePost}
                    disabled={!draft.trim() || posting}
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 19,
                      backgroundColor: draft.trim()
                        ? colors.teal
                        : isDark
                          ? 'rgba(255,255,255,0.1)'
                          : 'rgba(13,148,136,0.1)',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {posting ? (
                      <ActivityIndicator size="small" color="#FFF" />
                    ) : (
                      <Send size={16} color={draft.trim() ? '#FFF' : colors.textMuted} />
                    )}
                  </TouchableOpacity>
                </>
              ) : (
                <Text
                  style={{
                    flex: 1,
                    textAlign: 'center',
                    color: colors.textMuted,
                    fontSize: 13,
                    paddingVertical: 10,
                  }}
                >
                  Sign in to leave a comment
                </Text>
              )}
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

// ── Compose tip modal ─────────────────────────────────────────────────────────
function ComposeTipModal({
  visible,
  onClose,
  onPosted,
  colors,
  isDark,
  displayName,
}: {
  visible: boolean;
  onClose: () => void;
  onPosted: (item: FeedItem) => void;
  colors: any;
  isDark: boolean;
  displayName: string;
}) {
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState('');
  const [posting, setPosting] = useState(false);

  const handlePost = async () => {
    if (!draft.trim()) return;
    setPosting(true);
    try {
      const res = await fetch(`${BASE}/api/community/tips`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: draft.trim(), displayName }),
      });
      if (res.ok) {
        const tip = await res.json();
        onPosted(tip);
        setDraft('');
        onClose();
      } else {
        Alert.alert('Error', 'Could not post your tip. Please try again.');
      }
    } catch (e) {
      console.error(e);
      Alert.alert('Error', 'Something went wrong.');
    } finally {
      setPosting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: isDark ? 'rgba(4,11,28,0.8)' : 'rgba(15,23,42,0.5)',
          justifyContent: 'flex-end',
        }}
      >
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View
            style={{
              backgroundColor: isDark ? '#0A1628' : '#FFFFFF',
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              padding: 20,
              paddingBottom: insets.bottom + 20,
              borderWidth: 1,
              borderColor: colors.cardBorder,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 16,
              }}
            >
              <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text }}>
                💡 Share a Fishing Tip
              </Text>
              <TouchableOpacity
                onPress={onClose}
                style={{
                  backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.07)',
                  borderRadius: 999,
                  padding: 6,
                  borderWidth: 1,
                  borderColor: colors.cardBorder,
                }}
              >
                <X size={16} color={colors.text} />
              </TouchableOpacity>
            </View>

            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Share a tip, technique, bait recommendation, or local insight…"
              placeholderTextColor={colors.textMuted}
              style={{
                backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(13,148,136,0.05)',
                borderRadius: 14,
                paddingHorizontal: 14,
                paddingTop: 12,
                paddingBottom: 12,
                fontSize: 14,
                color: colors.text,
                borderWidth: 1,
                borderColor: colors.cardBorder,
                minHeight: 110,
                textAlignVertical: 'top',
                marginBottom: 12,
              }}
              multiline
              maxLength={1000}
              autoFocus
            />

            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 11, color: colors.textMuted }}>{draft.length} / 1000</Text>
              <TouchableOpacity
                onPress={handlePost}
                disabled={!draft.trim() || posting}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  backgroundColor: draft.trim()
                    ? colors.teal
                    : isDark
                      ? 'rgba(255,255,255,0.1)'
                      : 'rgba(13,148,136,0.1)',
                  borderRadius: 999,
                  paddingHorizontal: 20,
                  paddingVertical: 12,
                }}
              >
                {posting ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <>
                    <Send size={15} color={draft.trim() ? '#FFF' : colors.textMuted} />
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: '800',
                        color: draft.trim() ? '#FFF' : colors.textMuted,
                      }}
                    >
                      Post Tip
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

// ── Report and Block handlers ─────────────────────────────────────────────────
async function handleReportContent(
  itemId: number,
  itemType: 'catch' | 'tip' | 'comment',
  reason: string
) {
  try {
    const response = await fetch(`${BASE}/api/report-abuse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        item_type: itemType,
        item_id: itemId,
        reason,
      }),
    });
    if (!response.ok) throw new Error('Failed to report content');
    Alert.alert('Reported', 'Thank you for helping keep our community safe.');
  } catch (e) {
    console.error('[Community] handleReportContent error:', e);
    Alert.alert('Error', 'Could not submit report. Please try again.');
  }
}

async function handleBlockUser(userId: string, userName: string, onSuccess?: () => void) {
  Alert.alert(
    'Block User',
    `Are you sure you want to block ${userName}? You will no longer see their posts or comments.`,
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Block',
        style: 'destructive',
        onPress: async () => {
          try {
            const response = await fetch(`${BASE}/api/blocked-users`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ blocked_user_id: userId }),
            });
            if (!response.ok) throw new Error('Failed to block user');
            Alert.alert('Blocked', `You have blocked ${userName}.`);
            if (onSuccess) onSuccess();
          } catch (e) {
            console.error('[Community] handleBlockUser error:', e);
            Alert.alert('Error', 'Could not block user. Please try again.');
          }
        },
      },
    ]
  );
}

function showContentMenu(
  itemId: number,
  itemType: 'catch' | 'tip' | 'comment',
  userId: string,
  userName: string,
  currentUserId: string | null,
  onRefresh?: () => void
) {
  // Don't show menu for own content
  if (userId === currentUserId) return;

  Alert.alert('Content Options', '', [
    {
      text: 'Report Content',
      onPress: () => {
        Alert.alert('Report Content', 'Why are you reporting this?', [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Spam',
            onPress: () => handleReportContent(itemId, itemType, 'spam'),
          },
          {
            text: 'Inappropriate',
            onPress: () => handleReportContent(itemId, itemType, 'inappropriate'),
          },
          {
            text: 'Harassment',
            onPress: () => handleReportContent(itemId, itemType, 'harassment'),
          },
          {
            text: 'Other',
            onPress: () => handleReportContent(itemId, itemType, 'other'),
          },
        ]);
      },
    },
    {
      text: 'Block User',
      style: 'destructive',
      onPress: () => handleBlockUser(userId, userName, onRefresh),
    },
    { text: 'Cancel', style: 'cancel' },
  ]);
}

// ── Main screen ───────────────────────────────────────────────────────────────
export default function CommunityScreen() {
  const insets = useSafeAreaInsets();
  const { isDark, colors } = useTheme();
  const { auth, signIn } = useAuth();

  const userId = auth?.user?.id ?? null;
  const userName = auth?.user?.name ?? 'Angler';

  const [activeTab, setActiveTab] = useState<Tab>('catches');
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [commentItem, setCommentItem] = useState<FeedItem | null>(null);
  const [showCompose, setShowCompose] = useState(false);

  const fetchFeed = useCallback(
    async (tab: Tab, isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        const params = new URLSearchParams({ tab, limit: '30', ...(userId ? { userId } : {}) });
        const res = await fetch(`${BASE}/api/community/feed?${params}`);
        if (res.ok) setFeed(await res.json());
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [userId]
  );

  useFocusEffect(
    useCallback(() => {
      fetchFeed(activeTab);
    }, [fetchFeed, activeTab])
  );

  const handleTabChange = (tab: Tab) => {
    setActiveTab(tab);
    fetchFeed(tab);
  };

  const handleLike = async (item: FeedItem) => {
    if (!userId) {
      Alert.alert('Sign In Required', 'Please sign in to like posts.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign In', onPress: () => signIn() },
      ]);
      return;
    }
    // Optimistic update
    setFeed((prev) =>
      prev.map((f) =>
        f.id === item.id && f.type === item.type
          ? {
              ...f,
              viewer_liked: !f.viewer_liked,
              like_count: f.viewer_liked ? f.like_count - 1 : f.like_count + 1,
            }
          : f
      )
    );
    try {
      await fetch(`${BASE}/api/community/likes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: item.type, id: item.id, userId }),
      });
    } catch (e) {
      console.error(e);
      // Revert
      setFeed((prev) =>
        prev.map((f) =>
          f.id === item.id && f.type === item.type
            ? {
                ...f,
                viewer_liked: !f.viewer_liked,
                like_count: f.viewer_liked ? f.like_count - 1 : f.like_count + 1,
              }
            : f
        )
      );
    }
  };

  const openComments = (item: FeedItem) => {
    if (!userId) {
      Alert.alert('Sign In Required', 'Please sign in to comment.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign In', onPress: () => signIn() },
      ]);
      return;
    }
    setCommentItem(item);
  };

  const handleCommentPosted = (item: FeedItem) => {
    setFeed((prev) =>
      prev.map((f) =>
        f.id === item.id && f.type === item.type ? { ...f, comment_count: f.comment_count + 1 } : f
      )
    );
  };

  const handleTipPosted = (tip: FeedItem) => {
    setFeed((prev) => [tip, ...prev]);
    setActiveTab('tips');
  };

  const displayedFeed = feed.filter((f) => f.type === (activeTab === 'catches' ? 'catch' : 'tip'));

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {isDark && (
        <>
          <Image
            source={UNDERWATER_BG}
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
            contentFit="cover"
            cachePolicy="memory-disk"
            pointerEvents="none"
          />
          <View
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(4,11,28,0.52)',
            }}
            pointerEvents="none"
          />
          <AnimatedFishOverlay palette="dark" />
        </>
      )}

      {/* Header */}
      <View
        style={{
          paddingTop: insets.top + 14,
          paddingHorizontal: 16,
          paddingBottom: 10,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <LogoBadge size={52} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 20, fontWeight: '800', color: colors.text }}>Community</Text>
          <Text style={{ fontSize: 12, color: colors.textSub }}>Catches & tips from anglers</Text>
        </View>
        {/* Facebook follow pill */}
        <TouchableOpacity
          onPress={() => Linking.openURL(FB_PAGE_URL)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 5,
            backgroundColor: '#1877F2',
            borderRadius: 999,
            paddingHorizontal: 10,
            paddingVertical: 7,
          }}
          activeOpacity={0.85}
        >
          <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 13 }}>f</Text>
          <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 11 }}>Follow</Text>
        </TouchableOpacity>
        {userId ? (
          <TouchableOpacity
            onPress={() => setShowCompose(true)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              backgroundColor: colors.teal,
              borderRadius: 999,
              paddingHorizontal: 14,
              paddingVertical: 9,
              shadowColor: colors.teal,
              shadowOffset: { width: 0, height: 3 },
              shadowOpacity: 0.4,
              shadowRadius: 8,
              elevation: 4,
            }}
          >
            <Plus size={14} color="#FFF" />
            <Text style={{ fontSize: 13, fontWeight: '800', color: '#FFF' }}>Tip</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Contact email banner */}
      <View
        style={{
          backgroundColor: colors.card,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: colors.cardBorder,
          marginHorizontal: 16,
          padding: 12,
          gap: 10,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          shadowColor: isDark ? '#000' : 'rgba(13,148,136,0.1)',
          shadowOffset: { width: 0, height: 3 },
          shadowOpacity: 0.4,
          shadowRadius: 8,
          elevation: 4,
        }}
      >
        <Text
          style={{
            fontSize: 13,
            color: colors.textMuted,
            fontWeight: '600',
            flex: 1,
            textAlign: 'center',
          }}
        >
          Report objectionable content
        </Text>
        <TouchableOpacity
          onPress={() => Linking.openURL('mailto:community@reel-smart.com')}
          style={{
            backgroundColor: colors.teal,
            borderRadius: 999,
            paddingHorizontal: 12,
            paddingVertical: 6,
            shadowColor: colors.teal,
            shadowOffset: { width: 0, height: 3 },
            shadowOpacity: 0.4,
            shadowRadius: 8,
            elevation: 4,
          }}
        >
          <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 13 }}>Send email</Text>
        </TouchableOpacity>
      </View>

      {/* Contact banner for reporting objectionable content */}
      <TouchableOpacity
        onPress={() =>
          Linking.openURL('mailto:support@reel-smart.com?subject=Report%20Objectionable%20Content')
        }
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          marginHorizontal: 16,
          marginBottom: 10,
          backgroundColor: isDark ? 'rgba(248,113,113,0.12)' : 'rgba(248,113,113,0.08)',
          borderRadius: 10,
          paddingHorizontal: 12,
          paddingVertical: 9,
          borderWidth: 1,
          borderColor: 'rgba(248,113,113,0.3)',
        }}
        activeOpacity={0.75}
      >
        <Mail size={14} color="#F87171" />
        <Text
          style={{
            flex: 1,
            fontSize: 11,
            color: isDark ? 'rgba(252,165,165,0.85)' : '#DC2626',
            fontWeight: '600',
          }}
        >
          Report objectionable content: support@reel-smart.com
        </Text>
      </TouchableOpacity>

      {/* Segment tabs */}
      <View
        style={{
          flexDirection: 'row',
          marginHorizontal: 16,
          marginBottom: 12,
          backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(13,148,136,0.06)',
          borderRadius: 12,
          padding: 3,
          borderWidth: 1,
          borderColor: colors.cardBorder,
        }}
      >
        {(['catches', 'tips'] as Tab[]).map((tab) => (
          <TouchableOpacity
            key={tab}
            onPress={() => handleTabChange(tab)}
            style={{
              flex: 1,
              paddingVertical: 9,
              borderRadius: 10,
              alignItems: 'center',
              backgroundColor:
                activeTab === tab
                  ? isDark
                    ? 'rgba(45,212,191,0.2)'
                    : 'rgba(13,148,136,0.15)'
                  : 'transparent',
              borderWidth: activeTab === tab ? 1 : 0,
              borderColor: colors.cardBorder,
            }}
          >
            <Text
              style={{
                fontSize: 13,
                fontWeight: '800',
                color: activeTab === tab ? colors.teal : colors.textMuted,
              }}
            >
              {tab === 'catches' ? '🎣 Catches' : '💡 Tips'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Sign-in nudge */}
      {!userId ? (
        <TouchableOpacity
          onPress={() => signIn()}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            marginHorizontal: 16,
            marginBottom: 12,
            backgroundColor: isDark ? 'rgba(45,212,191,0.12)' : 'rgba(13,148,136,0.08)',
            borderRadius: 12,
            paddingHorizontal: 14,
            paddingVertical: 10,
            borderWidth: 1,
            borderColor: colors.teal + '55',
          }}
        >
          <Users size={16} color={colors.teal} />
          <Text style={{ flex: 1, fontSize: 13, color: colors.textSub, fontWeight: '600' }}>
            Sign in to like, comment & share tips
          </Text>
          <View style={{ transform: [{ rotate: '-90deg' }] }}>
            <ChevronDown size={14} color={colors.teal} />
          </View>
        </TouchableOpacity>
      ) : null}

      {/* Feed */}
      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator color={colors.teal} size="large" />
          <Text style={{ color: colors.textMuted, marginTop: 14, fontSize: 13 }}>
            Loading community…
          </Text>
        </View>
      ) : displayedFeed.length === 0 ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 }}>
          {activeTab === 'catches' ? (
            <Fish size={48} color={colors.teal + '88'} />
          ) : (
            <Lightbulb size={48} color={colors.teal + '88'} />
          )}
          <Text
            style={{
              fontSize: 15,
              color: colors.textMuted,
              textAlign: 'center',
              fontWeight: '600',
              marginTop: 16,
              lineHeight: 22,
            }}
          >
            {activeTab === 'catches'
              ? 'No community catches yet.\nLog a catch to be the first!'
              : 'No fishing tips yet.\nTap "+ Tip" to share your knowledge!'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={displayedFeed}
          keyExtractor={(item) => `${item.type}-${item.id}`}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 24 }}
          onRefresh={() => fetchFeed(activeTab, true)}
          refreshing={refreshing}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) =>
            item.type === 'catch' ? (
              <CatchCard
                item={item}
                onLike={handleLike}
                onComment={openComments}
                colors={colors}
                isDark={isDark}
                currentUserId={userId}
                onRefresh={() => fetchFeed(activeTab, true)}
              />
            ) : (
              <TipCard
                item={item}
                onLike={handleLike}
                onComment={openComments}
                colors={colors}
                isDark={isDark}
                currentUserId={userId}
                onRefresh={() => fetchFeed(activeTab, true)}
              />
            )
          }
        />
      )}

      {/* Comment sheet */}
      <CommentSheet
        visible={!!commentItem}
        item={commentItem}
        onClose={() => setCommentItem(null)}
        onCommentPosted={handleCommentPosted}
        currentUserId={userId}
        currentUserName={userName}
        colors={colors}
        isDark={isDark}
      />

      {/* Compose tip modal */}
      <ComposeTipModal
        visible={showCompose}
        onClose={() => setShowCompose(false)}
        onPosted={handleTipPosted}
        colors={colors}
        isDark={isDark}
        displayName={userName}
      />
    </View>
  );
}
