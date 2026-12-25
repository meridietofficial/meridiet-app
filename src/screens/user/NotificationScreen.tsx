import React, { useState, useCallback } from 'react'
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from 'react-native'
import { useFocusEffect } from '@react-navigation/native'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import AppHeader from '../../components/AppHeader'
import notificationsApi, { type AppNotification } from '../../api/notificationsApi'
import { Colors, FontSize, FontWeight, Spacing, Radius } from '../../theme/colors'
import type { UserStackParamList } from '../../navigation/types'

type Props = {
  navigation: NativeStackNavigationProp<UserStackParamList, 'Notifications'>
}

type IconName = React.ComponentProps<typeof Ionicons>['name']

function typeIcon(type: AppNotification['type']): { name: IconName; color: string; bg: string } {
  switch (type) {
    case 'appointment': return { name: 'calendar-outline',   color: '#006E1B', bg: '#EAF7ED' }
    case 'diet_plan':   return { name: 'nutrition-outline',  color: '#F59E0B', bg: '#FEF3C7' }
    case 'payment':     return { name: 'card-outline',       color: '#3B82F6', bg: '#EFF6FF' }
    default:            return { name: 'notifications-outline', color: '#6B7280', bg: '#F3F4F6' }
  }
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins  = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days  = Math.floor(diff / 86400000)
  if (mins < 1)   return 'Just now'
  if (mins < 60)  return `${mins}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days < 7)   return `${days}d ago`
  return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

export default function NotificationScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets()
  const [notifications, setNotifications] = useState<AppNotification[]>([])
  const [page, setPage]           = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading]     = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [markingAll, setMarkingAll]   = useState(false)
  const hasUnread = notifications.some(n => !n.is_read)

  const load = useCallback(async (pageNum = 1, replace = true) => {
    try {
      const res = await notificationsApi.list(pageNum)
      const data = res.data
      setTotalPages(data.total_pages)
      setPage(pageNum)
      setNotifications(prev => replace ? data.notifications : [...prev, ...data.notifications])
    } catch {}
  }, [])

  useFocusEffect(useCallback(() => {
    setLoading(true)
    load(1, true).finally(() => setLoading(false))
  }, [load]))

  const onRefresh = async () => {
    setRefreshing(true)
    await load(1, true)
    setRefreshing(false)
  }

  const onLoadMore = async () => {
    if (loadingMore || page >= totalPages) return
    setLoadingMore(true)
    await load(page + 1, false)
    setLoadingMore(false)
  }

  const handleTap = async (item: AppNotification) => {
    if (!item.is_read) {
      notificationsApi.markRead(item.id).catch(() => {})
      setNotifications(prev =>
        prev.map(n => n.id === item.id ? { ...n, is_read: true } : n)
      )
    }
    if (item.type === 'appointment' && item.data?.appointment_id) {
      // Navigate to appointment detail if available
    }
  }

  const handleMarkAll = async () => {
    if (!hasUnread || markingAll) return
    setMarkingAll(true)
    try {
      await notificationsApi.markAllRead()
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
    } catch {}
    setMarkingAll(false)
  }

  const renderItem = ({ item }: { item: AppNotification }) => {
    const icon = typeIcon(item.type)
    return (
      <TouchableOpacity
        style={[s.item, !item.is_read && s.itemUnread]}
        onPress={() => handleTap(item)}
        activeOpacity={0.7}
      >
        <View style={[s.iconWrap, { backgroundColor: icon.bg }]}>
          <Ionicons name={icon.name} size={20} color={icon.color} />
        </View>

        <View style={s.textWrap}>
          <View style={s.titleRow}>
            <Text style={[s.title, !item.is_read && s.titleUnread]} numberOfLines={1}>
              {item.title}
            </Text>
            {!item.is_read && <View style={s.dot} />}
          </View>
          <Text style={s.body} numberOfLines={2}>{item.body}</Text>
          <Text style={s.time}>{timeAgo(item.created_at)}</Text>
        </View>
      </TouchableOpacity>
    )
  }

  const renderEmpty = () => {
    if (loading) return null
    return (
      <View style={s.empty}>
        <Ionicons name="notifications-off-outline" size={52} color={Colors.border} />
        <Text style={s.emptyTitle}>No notifications yet</Text>
        <Text style={s.emptyBody}>We'll notify you about appointments,{'\n'}diet plans and more.</Text>
      </View>
    )
  }

  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <AppHeader
        title="Notifications"
        showBack
        onBack={() => navigation.goBack()}
        rightIcon={hasUnread ? 'checkmark-done-outline' : undefined}
        onRightPress={handleMarkAll}
      />

      {loading ? (
        <View style={s.loader}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={item => String(item.id)}
          renderItem={renderItem}
          ListEmptyComponent={renderEmpty}
          contentContainerStyle={notifications.length === 0 ? s.emptyContainer : s.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} tintColor={Colors.primary} />}
          onEndReached={onLoadMore}
          onEndReachedThreshold={0.3}
          ListFooterComponent={
            loadingMore
              ? <ActivityIndicator size="small" color={Colors.primary} style={s.footerLoader} />
              : null
          }
          ItemSeparatorComponent={() => <View style={s.separator} />}
        />
      )}
    </View>
  )
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingVertical: Spacing.sm,
  },
  emptyContainer: {
    flexGrow: 1,
  },

  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
    backgroundColor: Colors.surface,
  },
  itemUnread: {
    backgroundColor: '#F0FAF1',
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  textWrap: {
    flex: 1,
    gap: 3,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    flex: 1,
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium,
    color: Colors.text,
  },
  titleUnread: {
    fontWeight: FontWeight.bold,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
    flexShrink: 0,
  },
  body: {
    fontSize: FontSize.small,
    color: Colors.textMuted,
    lineHeight: 18,
  },
  time: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  separator: {
    height: 1,
    backgroundColor: Colors.border,
    marginLeft: Spacing.md + 42 + 12,
  },

  // Empty state
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: FontSize.cardHeading,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
    marginTop: 8,
  },
  emptyBody: {
    fontSize: FontSize.body,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 22,
  },

  footerLoader: {
    paddingVertical: 16,
  },
})
