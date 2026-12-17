import React, { useCallback, useEffect, useState, useMemo } from 'react';
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  TextInput,
  Pressable,
  useWindowDimensions,
} from 'react-native';

import Screen from '../../components/Screen';
import GlassCard from '../../components/GlassCard';
import GlassButton from '../../components/GlassButton';
import GamerHudHeader from '../../components/GamerHudHeader';
import GamerProfileModal from '../../components/GamerProfileModal';
import PartyDeciderModal from '../../components/PartyDeciderModal';
import ConfettiOverlay from '../../components/ConfettiOverlay';
import GameActionModal from '../../components/GameActionModal';
import AppBottomNav from '../../components/AppBottomNav';
import GameArtwork from '../../components/GameArtwork';
import ReferenceHeader from '../../components/ReferenceHeader';
import ReferenceGameCard from '../../components/ReferenceGameCard';
import GameHeroIllustration from '../../components/GameHeroIllustration';

import colors from '../../theme/colors';
import { getGames } from '../../api/gameApi';
import { getApiErrorMessage } from '../../api/apiUtils';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { playSfx } from '../../utils/soundEffects';
import {
  getGamerStats,
  calculateLevel,
  getRankTitle,
  subscribeProgression,
  syncServerExperiencePoints,
} from '../../utils/gamerProgression';
import { getCurrentUserProfile } from '../../api/userApi';
import {
  isSocialDeductionGame,
  matchesGameCategory,
  supportsPassAndPlay,
} from '../../utils/gameCatalog';

const FILTER_ALL = 'ALL';
const FILTER_DEDUCTION = 'SOCIAL_DEDUCTION';
const FILTER_PARTY = 'PARTY';
const FILTER_LOCAL = 'LOCAL';

export default function HomeScreen({ navigation }) {
  const { user, isAdmin } = useAuth();
  const { showToast } = useToast();
  const { width, height } = useWindowDimensions();
  const isCompactMobile = Platform.OS !== 'web' || width <= 768;

  const [games, setGames] = useState([]);
  const [loadingGames, setLoadingGames] = useState(true);
  const [gamesLoadError, setGamesLoadError] = useState(false);
  const [featuredGame, setFeaturedGame] = useState(null);
  const [actionGame, setActionGame] = useState(null);

  // Search & Filter State
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState(FILTER_ALL);

  // Modals & Celebrations
  const [profileModalVisible, setProfileModalVisible] = useState(false);
  const [deciderModalVisible, setDeciderModalVisible] = useState(false);
  const [deciderTab, setDeciderTab] = useState('dice');
  const [confettiActive, setConfettiActive] = useState(false);

  // Gamer stats
  const [gamerStats, setGamerStats] = useState(getGamerStats());

  useEffect(() => {
    const unsubscribeProgression = subscribeProgression((stats) => {
      setGamerStats({ ...stats });
    });
    loadGamesList();
    return unsubscribeProgression;
  }, []);

  useFocusEffect(useCallback(() => {
    let active = true;
    getCurrentUserProfile()
      .then((profile) => {
        if (active) return syncServerExperiencePoints(profile?.experiencePoints);
      })
      .catch((error) => console.error('Failed to sync player XP:', error));
    return () => { active = false; };
  }, []));

  async function loadGamesList() {
    try {
      setLoadingGames(true);
      setGamesLoadError(false);
      const response = await getGames();
      const list = Array.isArray(response)
        ? response
        : Array.isArray(response?.data)
          ? response.data
          : [];
      const activeOnly = list.filter((g) => g.status === 'ACTIVE');

      setGames(activeOnly);
      setFeaturedGame(activeOnly[0] || null);
    } catch (error) {
      console.error('Failed to load games:', error);
      setGames([]);
      setFeaturedGame(null);
      setGamesLoadError(true);
      showToast(getApiErrorMessage(error, 'Could not load available games.'));
    } finally {
      setLoadingGames(false);
    }
  }

  const displayName = user?.displayName || user?.username || 'Player';
  const { level, progressPercent, currentLevelXp } = calculateLevel(
    gamerStats.xp + (gamerStats.serverXp || 0)
  );
  const rankTitle = getRankTitle(level);

  // Filtered games
  const filteredGames = useMemo(() => {
    return games.filter((game) => {
      const name = (game.name || '').toLowerCase();
      const desc = (game.description || '').toLowerCase();
      const type = String(game.gameType || game.type || '').toLowerCase();
      const slug = String(game.slug || '').toLowerCase();
      const q = search.trim().toLowerCase();

      const matchesSearch = !q
        || name.includes(q)
        || desc.includes(q)
        || type.includes(q)
        || slug.includes(q);
      if (!matchesSearch) return false;

      return matchesGameCategory(game, activeFilter);
    });
  }, [games, search, activeFilter]);

  const handleOpenCreateRoom = (game) => {
    playSfx('start');
    if (game?.gameId) {
      navigation.navigate('CreateRoom', {
        gameId: game.gameId,
        gameName: game.name,
      });
    } else {
      navigation.navigate('GameCatalog');
    }
  };

  const handleOpenPassAndPlay = (slug = 'deception-around-us') => {
    playSfx('start');
    if (slug === 'guess-the-imposter') {
      navigation.navigate('GuessTheImposter');
      return;
    }
    navigation.navigate('PassAndPlay', { gameSlug: slug });
  };

  const openGameActions = (game) => {
    if (!game) return;
    playSfx('click');
    setActionGame(game);
  };

  const handleActionOffline = () => {
    const game = actionGame;
    setActionGame(null);
    if (!game) return;
    handleOpenPassAndPlay(game.slug);
  };

  const handleActionOnline = () => {
    const game = actionGame;
    setActionGame(null);
    if (!game) return;
    navigation.navigate('OnlineMatchmaking', { game });
  };

  const handleActionCreateRoom = () => {
    const game = actionGame;
    setActionGame(null);
    if (!game) return;
    handleOpenCreateRoom(game);
  };

  const openDecider = (tab = 'teams') => {
    setDeciderTab(tab);
    setDeciderModalVisible(true);
  };

  const triggerCelebration = () => {
    setConfettiActive(true);
    playSfx('fanfare');
  };

  return (
    <Screen>
      <AppBottomNav navigation={navigation} active="Home" />
      <ConfettiOverlay active={confettiActive} onFinished={() => setConfettiActive(false)} />
      <GameActionModal
        visible={Boolean(actionGame)}
        game={actionGame}
        supportsOffline={Boolean(actionGame && supportsPassAndPlay(actionGame))}
        onClose={() => setActionGame(null)}
        onOffline={handleActionOffline}
        onOnline={handleActionOnline}
        onCreateRoom={handleActionCreateRoom}
      />

      {isCompactMobile ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.mobileContainer,
            width < 360 && styles.mobileContainerSmall,
            height < 700 && styles.mobileContainerShort,
          ]}
        >
          <ReferenceHeader
            user={user}
            compact
            subtitle="GOOD DAY"
            title={displayName}
            onProfile={() => setProfileModalVisible(true)}
            right={
              <Pressable accessibilityRole="button" style={styles.notificationButton} hitSlop={8}>
                <Text style={styles.notificationIcon}>●</Text>
              </Pressable>
            }
          />

          <View style={[styles.mobileHero, width < 360 && styles.mobileHeroSmall]}>
            <View style={styles.mobileHeroGlow} />
            <View style={styles.mobileHeroArt}>
              <GameHeroIllustration slug={featuredGame?.slug} title={featuredGame?.name} />
            </View>
            <View style={styles.mobileHeroTop}>
              <Text style={styles.mobileHeroEyebrow}>GAME HUB</Text>
              <Text style={styles.mobileHeroTitle}>
                {featuredGame?.name || 'Choose a game'}
              </Text>
            </View>
            <Text style={styles.mobileHeroDescription}>
              {featuredGame?.description || 'Browse the GameHub library and start playing.'}
            </Text>
            <Pressable
              onPress={() => featuredGame
                ? openGameActions(featuredGame)
                : navigation.navigate('GameCatalog')}
              style={({ pressed }) => [
                styles.mobileHeroAction,
                pressed && styles.cardPressed,
              ]}
            >
              <Text style={styles.mobileHeroActionText}>PLAY</Text>
            </Pressable>
          </View>

          <View style={styles.mobileToolbox}>
            <Text style={styles.mobileSectionTitle}>PARTY TOOLS</Text>
            <View style={styles.mobileToolButtons}>
              {[
                { label: 'Teams', emoji: 'T', tab: 'teams', style: styles.teamsCard },
                { label: 'Buzzer', emoji: 'B', tab: 'buzzer', style: styles.buzzerCard },
                { label: 'Coin toss', emoji: 'C', tab: 'coin', style: styles.coinCard },
                { label: 'Turn picker', emoji: 'P', tab: 'picker', style: styles.pickerCard },
              ].map((tool) => (
                <Pressable
                  key={tool.tab}
                  onPress={() => openDecider(tool.tab)}
                  style={({ pressed }) => [
                    styles.mobileToolButton,
                    width < 360 && styles.mobileToolButtonSmall,
                    tool.style,
                    pressed && styles.cardPressed,
                  ]}
                >
                  <Text style={styles.mobileToolEmoji}>{tool.emoji}</Text>
                  <Text numberOfLines={1} style={styles.mobileToolLabel}>{tool.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.mobileSpotlight}>
            <View style={styles.mobileSectionHeading}>
              <Text style={styles.mobileSectionTitle}>FEATURED GAME</Text>
              <Text style={styles.sectionMeta}>
                {loadingGames ? 'LOADING' : `${games.length} GAMES`}
              </Text>
            </View>
            {featuredGame ? (
              <Pressable onPress={() => openGameActions(featuredGame)}>
              <GlassCard glow="purple" style={styles.mobileFeaturedCard}>
                <View style={styles.mobileFeaturedArt}>
                  <GameHeroIllustration slug={featuredGame.slug} title={featuredGame.name} />
                </View>
                <View style={styles.mobileFeaturedInfo}>
                  <Text numberOfLines={1} style={styles.mobileFeaturedName}>{featuredGame.name}</Text>
                  <Text numberOfLines={1} style={styles.mobileFeaturedMeta}>
                    👥 {featuredGame.minPlayers || 4}–{featuredGame.maxPlayers || 15} players
                  </Text>
                  <Text numberOfLines={1} style={styles.mobileFeaturedDescription}>
                    {featuredGame.description || 'A multiplayer experience of deduction and survival.'}
                  </Text>
                </View>
                <View style={styles.mobileFeaturedActions}>
                  <GlassButton
                    title="HOST"
                    variant="primary"
                    size="small"
                    onPress={() => handleOpenCreateRoom(featuredGame)}
                    style={styles.mobileButton}
                    textStyle={styles.mobileButtonText}
                  />
                  {supportsPassAndPlay(featuredGame) && (
                    <GlassButton
                      title="PASS & PLAY"
                      variant="secondary"
                      size="small"
                      onPress={() => handleOpenPassAndPlay(featuredGame.slug)}
                      style={styles.mobileButton}
                      textStyle={styles.mobileButtonText}
                    />
                  )}
                </View>

              </GlassCard>
              </Pressable>
            ) : (
              <View style={styles.mobileEmptyFeatured}>
                {loadingGames ? (
                  <ActivityIndicator color={colors.primary} />
                ) : (
                  <>
                    <Text style={styles.mobileFeaturedMeta}>
                      {gamesLoadError ? 'Games are unavailable right now.' : 'No games are available yet.'}
                    </Text>
                    {gamesLoadError && (
                      <Pressable onPress={loadGamesList}>
                        <Text style={styles.mobileRetryText}>TRY AGAIN</Text>
                      </Pressable>
                    )}
                  </>
                )}
              </View>
            )}
          </View>

          {!loadingGames && !gamesLoadError && games.length > 0 && (
            <View style={styles.mobileYourGames}>
              <View style={styles.mobileSectionHeading}>
                <Text style={styles.mobileSectionTitle}>YOUR GAMES</Text>
                <Pressable onPress={() => navigation.navigate('GameCatalog')}>
                  <Text style={styles.mobileSeeAll}>View all</Text>
                </Pressable>
              </View>
              {games.slice(0, 3).map((game) => (
                <ReferenceGameCard
                  key={game.gameId || game.slug}
                  game={game}
                  onPress={() => openGameActions(game)}
                  onPlay={() => openGameActions(game)}
                />
              ))}
            </View>
          )}

          <GlassButton
            title={loadingGames ? 'BROWSE GAME CATALOG' : `BROWSE ALL ${games.length} GAMES`}
            variant="cyan"
            onPress={() => navigation.navigate('GameCatalog')}
            style={styles.mobileCatalogButton}
            textStyle={styles.mobileButtonText}
          />

          <View style={styles.mobileLinks}>
            <Pressable onPress={() => navigation.navigate('Tutorial')}>
              <Text style={styles.mobileLinkText}>HOW IT WORKS ↗</Text>
            </Pressable>
            {isAdmin && (
              <Pressable onPress={() => navigation.navigate('AdminDashboard')}>
                <Text style={styles.mobileLinkText}>ADMIN STUDIO ↗</Text>
              </Pressable>
            )}
          </View>
        </ScrollView>
      ) : (
        <ScrollView
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
        >
        {/* GAMER HUD HEADER */}
        <ReferenceHeader
          user={user}
          subtitle="GAMEHUB"
          title={`Welcome, ${displayName}`}
          onProfile={() => setProfileModalVisible(true)}
        />

        {/* HERO ARENA BANNER */}
        <View style={styles.heroBanner}>
          <View style={styles.heroGlow} />
          <View style={styles.heroContent}>
            <View style={styles.heroKickerRow}>
              <View style={styles.livePulseDot} />
              <Text style={styles.heroKicker}>MULTIPLAYER ARENA ONLINE</Text>
            </View>

            <Text style={styles.heroTitle}>
              Welcome, <Text style={styles.heroTitleHighlight}>{displayName}</Text>
            </Text>
            <Text style={styles.heroSubtitle}>
              Assemble your crew, dive into social deduction, or settle friendly rivalries.
            </Text>

            {/* Mini XP Quick Bar */}
            <Pressable
              onPress={() => setProfileModalVisible(true)}
              style={styles.heroXpBar}
            >
              <View style={styles.heroXpInfo}>
                <Text style={styles.heroXpLabel}>{rankTitle}</Text>
                <Text style={styles.heroXpVal}>LVL {level} · {currentLevelXp}/250 XP</Text>
              </View>
              <View style={styles.heroXpTrack}>
                <View style={[styles.heroXpFill, { width: `${progressPercent}%` }]} />
              </View>
            </Pressable>

            {/* Hero Quick CTA */}
            <View style={styles.heroButtonsRow}>
              <GlassButton
                title="FIND ONLINE PLAYERS"
                variant="primary"
                size="medium"
                onPress={() => navigation.navigate('OnlineMatchmaking', { game: featuredGame || undefined })}
                style={styles.heroMainBtn}
              />
              <GlassButton
                title="RECENT GAMES"
                variant="secondary"
                size="medium"
                onPress={() => navigation.navigate('RecentGames')}
                style={styles.heroSecBtn}
              />
            </View>
          </View>

          {/* Playful Floating Game Elements */}
          <View style={styles.heroArtSide}>
            <Text style={styles.heroBigEmoji}>👾</Text>
            <View style={styles.heroSparkleOne}><Text style={styles.sparkleText}>✨</Text></View>
            <View style={styles.heroSparkleTwo}><Text style={styles.sparkleText}>⚡</Text></View>
          </View>
        </View>

        {/* ARCADE PARTY UTILITIES ROW */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>PARTY TOOLBOX 🕹️</Text>
          <Text style={styles.sectionMeta}>INSTANT UTILITIES</Text>
        </View>

        <View style={styles.toolboxGrid}>
          <Pressable
            onPress={() => openDecider('teams')}
            style={({ pressed }) => [styles.toolboxCard, styles.teamsCard, pressed && styles.cardPressed]}
          >
            <Text style={styles.toolboxEmoji}>👥</Text>
            <Text style={styles.toolboxTitle}>Divide Teams</Text>
            <Text style={styles.toolboxDesc}>Random squad shuffler</Text>
          </Pressable>

          <Pressable
            onPress={() => openDecider('buzzer')}
            style={({ pressed }) => [styles.toolboxCard, styles.buzzerCard, pressed && styles.cardPressed]}
          >
            <Text style={styles.toolboxEmoji}>🚨</Text>
            <Text style={styles.toolboxTitle}>Team Buzzer</Text>
            <Text style={styles.toolboxDesc}>First to buzz lockout</Text>
          </Pressable>

          <Pressable
            onPress={() => openDecider('coin')}
            style={({ pressed }) => [styles.toolboxCard, styles.coinCard, pressed && styles.cardPressed]}
          >
            <Text style={styles.toolboxEmoji}>🪙</Text>
            <Text style={styles.toolboxTitle}>Coin Toss</Text>
            <Text style={styles.toolboxDesc}>Heads or Tails</Text>
          </Pressable>

          <Pressable
            onPress={() => openDecider('picker')}
            style={({ pressed }) => [styles.toolboxCard, styles.pickerCard, pressed && styles.cardPressed]}
          >
            <Text style={styles.toolboxEmoji}>🎯</Text>
            <Text style={styles.toolboxTitle}>Turn Picker</Text>
            <Text style={styles.toolboxDesc}>Select who starts</Text>
          </Pressable>
        </View>

        {/* FEATURED GAME SPOTLIGHT */}
        {featuredGame && (
          <View style={styles.spotlightSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>FEATURED GAME ⭐</Text>
              <Pressable onPress={() => navigation.navigate('GameCatalog')}>
                <Text style={styles.seeAllText}>All Games ↗</Text>
              </Pressable>
            </View>

            <Pressable onPress={() => openGameActions(featuredGame)}>
            <GlassCard glow="purple" style={styles.featuredGameCard}>
              <View style={styles.featuredDesktopArt}>
                <GameHeroIllustration slug={featuredGame.slug} title={featuredGame.name} />
              </View>
              <View style={styles.featuredTopRow}>
                <View style={styles.featuredBadge}>
                  <Text style={styles.featuredBadgeText}>FEATURED GAME</Text>
                </View>
                <Text style={styles.featuredCapacity}>
                  👥 {featuredGame.minPlayers || 4}–{featuredGame.maxPlayers || 15} Players
                </Text>
              </View>

              <Text style={styles.featuredGameTitle}>{featuredGame.name}</Text>
              <Text style={styles.featuredGameDesc} numberOfLines={3}>
                {featuredGame.description || 'A tense multiplayer experience of deduction and survival.'}
              </Text>

              {isSocialDeductionGame(featuredGame) && (
                <View style={styles.roleBadgesRow}>
                  <View style={[styles.roleBadge, { borderColor: colors.neonPink }]}>
                    <Text style={[styles.roleBadgeText, { color: colors.neonPink }]}>🐺 PREDATOR</Text>
                  </View>
                  <View style={[styles.roleBadge, { borderColor: colors.neonCyan }]}>
                    <Text style={[styles.roleBadgeText, { color: colors.neonCyan }]}>🕵️ DETECTIVE</Text>
                  </View>
                  <View style={[styles.roleBadge, { borderColor: colors.neonLime }]}>
                    <Text style={[styles.roleBadgeText, { color: colors.neonLime }]}>🩺 DOCTOR</Text>
                  </View>
                  <View style={[styles.roleBadge, { borderColor: colors.primary }]}>
                    <Text style={[styles.roleBadgeText, { color: colors.primary }]}>🕊️ INNOCENT</Text>
                  </View>
                </View>
              )}

              <View style={styles.featuredActionsRow}>
                <GlassButton
                  title="START ROOM 🎮"
                  variant="primary"
                  onPress={() => handleOpenCreateRoom(featuredGame)}
                  style={styles.featuredActionBtn}
                />
                {supportsPassAndPlay(featuredGame) && (
                  <GlassButton
                    title="PASS & PLAY 📱"
                    variant="secondary"
                    onPress={() => handleOpenPassAndPlay(featuredGame.slug)}
                    style={styles.featuredActionBtn}
                  />
                )}
              </View>
            </GlassCard>
            </Pressable>
          </View>
        )}

        {/* GAME LIBRARY & LIVE FILTERS */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>GAME CORNER 🎲</Text>
          <Text style={styles.sectionMeta}>{filteredGames.length} GAMES READY</Text>
        </View>

        {/* Live Search Bar */}
        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search games or genres..."
            placeholderTextColor={colors.textMuted}
            style={styles.searchInput}
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch('')} hitSlop={8}>
              <Text style={styles.clearSearchText}>✕</Text>
            </Pressable>
          )}
        </View>

        {/* Category Pills */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {[
            { id: FILTER_ALL, label: '✦ All Games' },
            { id: FILTER_DEDUCTION, label: '🕵️ Social Deduction' },
            { id: FILTER_PARTY, label: '🌊 Chill & Party' },
            { id: FILTER_LOCAL, label: '📱 Pass & Play' },
          ].map((cat) => {
            const active = activeFilter === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => { playSfx('click'); setActiveFilter(cat.id); }}
                style={[styles.filterChip, active && styles.activeFilterChip]}
              >
                <Text style={[styles.filterChipText, active && styles.activeFilterChipText]}>
                  {cat.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Games List */}
        {loadingGames ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.loadingText}>Summoning games...</Text>
          </View>
        ) : gamesLoadError ? (
          <View style={styles.emptyGamesBox}>
            <Text style={styles.emptyGamesEmoji}>📡</Text>
            <Text style={styles.emptyGamesTitle}>Couldn’t load games</Text>
            <Text style={styles.emptyGamesSubtitle}>Check your connection and try again.</Text>
            <GlassButton
              title="TRY AGAIN"
              variant="secondary"
              size="small"
              onPress={loadGamesList}
              style={{ marginTop: 12 }}
            />
          </View>
        ) : filteredGames.length > 0 ? (
          <View style={styles.gamesList}>
            {filteredGames.map((game, index) => {
              const emojis = ['🕵️', '🐟', '🎲', '🧩', '🏆', '🎯'];
              const emoji = emojis[index % emojis.length];

              return (
                <Pressable
                  key={game.gameId || game._id || index}
                  onPress={() => openGameActions(game)}
                >
                <GlassCard style={styles.gameRowCard}>
                  <View style={styles.gameCardTop}>
                    <GameArtwork slug={game.slug} title={game.name} size={74} />
                    <View style={styles.gameDetails}>
                      <Text style={styles.gameName}>{game.name}</Text>
                      <Text numberOfLines={2} style={styles.gameDesc}>
                        {game.description || 'Fast-paced multiplayer entertainment.'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.gameCardBottom}>
                    <View style={styles.gamePillsRow}>
                      <View style={styles.gameMetaPill}>
                        <Text style={styles.gameMetaText}>👥 {game.minPlayers || 2}–{game.maxPlayers || 15}P</Text>
                      </View>
                      <View style={styles.gameMetaPill}>
                        <Text style={styles.gameMetaText}>⚡ READY</Text>
                      </View>
                    </View>

                    <View style={styles.gameCardButtons}>
                      {activeFilter === FILTER_LOCAL ? (
                        <GlassButton
                          title="PLAY"
                          variant="secondary"
                          size="small"
                          onPress={() => handleOpenPassAndPlay(game.slug)}
                        />
                      ) : (
                        <GlassButton
                          title="HOST"
                          variant="cyan"
                          size="small"
                          onPress={() => handleOpenCreateRoom(game)}
                        />
                      )}
                    </View>
                  </View>
                </GlassCard>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View style={styles.emptyGamesBox}>
            <Text style={styles.emptyGamesEmoji}>🛸</Text>
            <Text style={styles.emptyGamesTitle}>No games found</Text>
            <Text style={styles.emptyGamesSubtitle}>Try adjusting your search terms or filters.</Text>
            <GlassButton
              title="CLEAR FILTERS"
              variant="secondary"
              size="small"
              onPress={() => { setSearch(''); setActiveFilter(FILTER_ALL); }}
              style={{ marginTop: 12 }}
            />
          </View>
        )}

        {/* ADMIN PANEL SHORTCUT */}
        {isAdmin && (
          <Pressable
            onPress={() => navigation.navigate('AdminDashboard')}
            style={({ pressed }) => [styles.adminCard, pressed && styles.cardPressed]}
          >
            <Text style={styles.adminIcon}>🛠️</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.adminTitle}>GameHub Admin Studio</Text>
              <Text style={styles.adminDesc}>Create and manage games in the catalog</Text>
            </View>
            <Text style={styles.adminArrow}>→</Text>
          </Pressable>
        )}

        <View style={styles.aboutCard}>
          <Text style={styles.guideIcon}>🎮</Text>
          <View style={styles.aboutContent}>
            <Text style={styles.guideTitle}>What is GameHub?</Text>
            <Text style={styles.guideDesc}>
              A place to discover party games, meet players in public online rooms, host private matches, or play together on one device.
            </Text>
            <View style={styles.aboutActions}>
              <Pressable onPress={() => navigation.navigate('Tutorial')}>
                <Text style={styles.guideArrow}>HOW GAMEHUB WORKS ↗</Text>
              </Pressable>
              <Pressable onPress={() => navigation.navigate('GameCatalog')}>
                <Text style={styles.guideArrow}>BROWSE GAME GUIDES ↗</Text>
              </Pressable>
            </View>
          </View>
        </View>

        <Text style={styles.footerNote}>GAMEHUB · MULTIPLAYER ARENA ✦ READY PLAYER ONE</Text>
        </ScrollView>
      )}

      {/* GAMER PROFILE PASSPORT MODAL */}
      <GamerProfileModal
        visible={profileModalVisible}
        onClose={() => setProfileModalVisible(false)}
        user={user}
        onTriggerConfetti={triggerCelebration}
      />

      {/* PARTY UTILITIES (DICE / COIN / PICKER) MODAL */}
      <PartyDeciderModal
        visible={deciderModalVisible}
        onClose={() => setDeciderModalVisible(false)}
        initialTab={deciderTab}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
notificationButton: {
  width: 42,
  height: 42,
  borderRadius: 16,
  backgroundColor: '#25293B',
  borderWidth: 1,
  borderColor: 'rgba(255,255,255,0.10)',
  alignItems: 'center',
  justifyContent: 'center',
},
notificationIcon: {
  color: '#F17BAA',
  fontSize: 16,
},
  
/* MOBILE LAYOUT */
mobileContainer: {
  width: '100%',
  maxWidth: 560,
  alignSelf: 'center',
  gap: 14,
  paddingHorizontal: 16,
  paddingVertical: 10,
  paddingBottom: 94,
},
mobileContainerShort: {
  gap: 10,
  paddingVertical: 6,
  paddingBottom: 90,
},
mobileContainerSmall: {
  paddingHorizontal: 10,
  gap: 10,
},
mobileHero: {
  minHeight: 184,
  backgroundColor: '#25284A',
  borderRadius: 22,
  borderWidth: 1,
  borderColor: '#414A84',
  padding: 18,
  overflow: 'hidden',
  justifyContent: 'space-between',
},
mobileHeroSmall: {
  minHeight: 166,
  padding: 14,
},
mobileHeroArt: {
  position: 'absolute',
  right: -6,
  bottom: -5,
  opacity: 0.96,
},
mobileHeroGlow: {
  position: 'absolute',
  width: 210,
  height: 210,
  borderRadius: 105,
  backgroundColor: '#6976F7',
  opacity: 0.18,
  right: -70,
  top: -90,
},
mobileHeroTop: {
  gap: 4,
},
mobileHeroEyebrow: {
  color: '#9DA8FF',
  fontFamily: 'Inter-Bold',
  fontSize: 10,
  letterSpacing: 1.2,
},
mobileHeroDescription: {
  color: '#BEC3D9',
  fontFamily: 'Inter',
  fontSize: 12,
  lineHeight: 18,
  maxWidth: '72%',
},
mobileHeroAction: {
  width: 96,
  height: 44,
  borderRadius: 22,
  backgroundColor: '#6976F7',
  alignItems: 'center',
  justifyContent: 'center',
},
mobileHeroActionText: {
  color: '#FFFFFF',
  fontFamily: 'Inter-ExtraBold',
  fontSize: 12,
  letterSpacing: 0.8,
},
mobileHeroTitle: {
  color: '#F5F3FF',
  fontFamily: 'Inter-ExtraBold',
  fontSize: 21,
  marginBottom: 8,
},
mobileXpRow: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: 12,
},
mobileHeroButtons: {
  flexDirection: 'row',
  gap: 10,
},
mobileButton: {
  flex: 1,
  minHeight: 44,
  paddingHorizontal: 8,
  borderRadius: 13,
},
mobileButtonText: {
  fontSize: 10,
  letterSpacing: 0.3,
},
mobileToolbox: {
  gap: 9,
},
mobileSectionTitle: {
  color: '#F3F0FF',
  fontFamily: 'Inter-ExtraBold',
  fontSize: 13,
  letterSpacing: 0.6,
},
mobileToolButtons: {
  flexDirection: 'row',
  gap: 9,
},
mobileToolButton: {
  flex: 1,
  minWidth: 0,
  height: 68,
  borderRadius: 16,
  borderWidth: 1,
  alignItems: 'center',
  justifyContent: 'center',
  gap: 5,
  paddingHorizontal: 3,
},
mobileToolButtonSmall: {
  height: 62,
  borderRadius: 14,
},
mobileToolEmoji: {
  fontSize: 21,
},
mobileToolLabel: {
  color: '#F3F0FF',
  fontFamily: 'Inter-Bold',
  fontSize: 10,
},
mobileSpotlight: {
  gap: 9,
},
mobileYourGames: {
  gap: 8,
},
mobileSeeAll: {
  color: '#9DA8FF',
  fontFamily: 'Inter-Bold',
  fontSize: 11,
},
mobileSectionHeading: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'center',
},
mobileFeaturedCard: {
  padding: 15,
  gap: 10,
  minHeight: 178,
  overflow: 'hidden',
},
mobileFeaturedArt: {
  position: 'absolute',
  right: -10,
  bottom: -5,
  opacity: 0.92,
},
mobileFeaturedInfo: {
  gap: 4,
  maxWidth: '68%',
},
mobileFeaturedName: {
  color: '#F8F7FF',
  fontFamily: 'Inter-ExtraBold',
  fontSize: 17,
},
mobileFeaturedMeta: {
  color: '#B7A9F7',
  fontFamily: 'Inter-SemiBold',
  fontSize: 11,
},
mobileFeaturedDescription: {
  color: '#B7B6CC',
  fontFamily: 'Inter',
  fontSize: 11,
  lineHeight: 16,
},
mobileFeaturedActions: {
  flexDirection: 'row',
  gap: 9,
},
mobileEmptyFeatured: {
  minHeight: 85,
  alignItems: 'center',
  justifyContent: 'center',
  gap: 9,
  padding: 12,
  backgroundColor: '#202039',
  borderWidth: 1,
  borderColor: '#393653',
  borderRadius: 17,
},
mobileRetryText: {
  color: '#8BE9FF',
  fontFamily: 'Inter-Bold',
  fontSize: 11,
},
mobileCatalogButton: {
  minHeight: 46,
  borderRadius: 14,
},
mobileLinks: {
  flexDirection: 'row',
  justifyContent: 'center',
  gap: 24,
},
mobileLinkText: {
  color: '#B7A1FF',
  fontFamily: 'Inter-Bold',
  fontSize: 10,
  letterSpacing: 0.3,
},

/* MAIN DESKTOP CONTENT */
container: {
  paddingHorizontal: 22,
  paddingTop: 18,
  paddingBottom: 55,
  width: '100%',
  maxWidth: 1050,
  alignSelf: 'center',
},

/* HERO */
heroBanner: {
  backgroundColor: '#211E43',
  borderRadius: 26,
  borderWidth: 1,
  borderColor: '#484078',
  padding: 26,
  marginBottom: 30,
  position: 'relative',
  overflow: 'hidden',
  shadowColor: '#8B5CF6',
  shadowOffset: { width: 0, height: 8 },
  shadowOpacity: 0.18,
  shadowRadius: 22,
  flexDirection: 'row',
},
heroGlow: {
  position: 'absolute',
  top: -65,
  right: -35,
  width: 230,
  height: 230,
  borderRadius: 120,
  backgroundColor: 'rgba(139,92,246,0.20)',
},
heroContent: {
  flex: 1,
  zIndex: 2,
},
heroKickerRow: {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 8,
  marginBottom: 10,
},
livePulseDot: {
  width: 8,
  height: 8,
  borderRadius: 4,
  backgroundColor: '#4ADE80',
},
heroKicker: {
  color: '#78DDFB',
  fontFamily: 'Inter-Bold',
  fontSize: 10,
  letterSpacing: 1.2,
},
heroTitle: {
  color: '#F8F7FF',
  fontFamily: 'Inter-ExtraBold',
  fontSize: 30,
  letterSpacing: -0.8,
  marginBottom: 7,
},
heroTitleHighlight: {
  color: '#B7A1FF',
},
heroSubtitle: {
  color: '#B8B7D0',
  fontFamily: 'Inter',
  fontSize: 13,
  lineHeight: 20,
  marginBottom: 17,
},
heroXpBar: {
  backgroundColor: 'rgba(12,13,31,0.45)',
  borderRadius: 14,
  padding: 12,
  marginBottom: 17,
  borderWidth: 1,
  borderColor: 'rgba(255,255,255,0.09)',
},
heroXpInfo: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  marginBottom: 8,
},
heroXpLabel: {
  color: '#FBBF72',
  fontFamily: 'Inter-Bold',
  fontSize: 11,
},
heroXpVal: {
  color: '#B9B6D0',
  fontFamily: 'Inter-SemiBold',
  fontSize: 10,
},
heroXpTrack: {
  height: 7,
  borderRadius: 5,
  backgroundColor: '#38334F',
  overflow: 'hidden',
},
heroXpFill: {
  height: '100%',
  backgroundColor: '#A78BFA',
  borderRadius: 5,
},
heroButtonsRow: {
  flexDirection: 'row',
  gap: 12,
},
heroMainBtn: {
  flex: 1,
},
heroSecBtn: {
  flex: 1,
},
heroArtSide: {
  width: 105,
  alignItems: 'center',
  justifyContent: 'center',
  position: 'relative',
},
heroBigEmoji: {
  fontSize: 66,
},
heroSparkleOne: {
  position: 'absolute',
  top: 5,
  right: 0,
},
heroSparkleTwo: {
  position: 'absolute',
  bottom: 8,
  left: 0,
},
sparkleText: {
  fontSize: 20,
},

/* SECTION HEADINGS */
sectionHeader: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: 15,
  marginTop: 8,
},
sectionTitle: {
  color: '#F4F1FF',
  fontFamily: 'Inter-ExtraBold',
  fontSize: 16,
  letterSpacing: 0.2,
},
sectionMeta: {
  color: '#9291AE',
  fontFamily: 'Inter-Bold',
  fontSize: 10,
  letterSpacing: 0.6,
},
seeAllText: {
  color: '#8BE9FF',
  fontFamily: 'Inter-Bold',
  fontSize: 12,
},

/* PARTY TOOLBOX */
toolboxGrid: {
  flexDirection: 'row',
  flexWrap: 'wrap',
  gap: 12,
  marginBottom: 30,
},
toolboxCard: {
  flex: 1,
  minWidth: '46%',
  borderRadius: 19,
  padding: 17,
  borderWidth: 1,
  alignItems: 'flex-start',
},
teamsCard: {
  backgroundColor: '#172E43',
  borderColor: '#285573',
},
buzzerCard: {
  backgroundColor: '#3B202E',
  borderColor: '#74364E',
},
coinCard: {
  backgroundColor: '#3B3020',
  borderColor: '#72552C',
},
pickerCard: {
  backgroundColor: '#302449',
  borderColor: '#59417C',
},
toolboxEmoji: {
  fontSize: 29,
  marginBottom: 10,
},
toolboxTitle: {
  color: '#F6F3FF',
  fontFamily: 'Inter-ExtraBold',
  fontSize: 14,
  marginBottom: 4,
},
toolboxDesc: {
  color: '#B9B5CE',
  fontFamily: 'Inter',
  fontSize: 11,
},
cardPressed: {
  opacity: 0.78,
  transform: [{ scale: 0.98 }],
},

/* FEATURED GAME */
spotlightSection: {
  marginBottom: 30,
},
featuredGameCard: {
  padding: 22,
  position: 'relative',
  overflow: 'hidden',
},
featuredDesktopArt: {
  position: 'absolute',
  right: 28,
  bottom: 18,
  opacity: 0.95,
},
featuredTopRow: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: 14,
},
featuredBadge: {
  backgroundColor: 'rgba(167,139,250,0.14)',
  borderWidth: 1,
  borderColor: '#9275E8',
  paddingHorizontal: 10,
  paddingVertical: 5,
  borderRadius: 9,
},
featuredBadgeText: {
  color: '#C4B5FD',
  fontFamily: 'Inter-Bold',
  fontSize: 9,
  letterSpacing: 0.8,
},
featuredCapacity: {
  color: '#B8B5D0',
  fontFamily: 'Inter-SemiBold',
  fontSize: 11,
},
featuredGameTitle: {
  color: '#F8F7FF',
  fontFamily: 'Inter-ExtraBold',
  fontSize: 23,
  marginBottom: 8,
},
featuredGameDesc: {
  color: '#B8B7D0',
  fontFamily: 'Inter',
  fontSize: 13,
  lineHeight: 20,
  marginBottom: 15,
},
roleBadgesRow: {
  flexDirection: 'row',
  flexWrap: 'wrap',
  gap: 8,
  marginBottom: 18,
},
roleBadge: {
  borderWidth: 1,
  borderRadius: 10,
  paddingHorizontal: 10,
  paddingVertical: 5,
  backgroundColor: 'rgba(15,15,35,0.45)',
},
roleBadgeText: {
  fontFamily: 'Inter-Bold',
  fontSize: 9,
  letterSpacing: 0.4,
},
featuredActionsRow: {
  flexDirection: 'row',
  gap: 12,
},
featuredActionBtn: {
  flex: 1,
},

/* SEARCH */
searchBar: {
  flexDirection: 'row',
  alignItems: 'center',
  backgroundColor: '#202039',
  borderWidth: 1,
  borderColor: '#393653',
  borderRadius: 15,
  paddingHorizontal: 15,
  height: 49,
  marginBottom: 14,
},
searchIcon: {
  fontSize: 15,
  marginRight: 10,
},
searchInput: {
  flex: 1,
  color: '#F5F3FF',
  fontFamily: 'Inter',
  fontSize: 13,
},
clearSearchText: {
  color: '#AAA5C4',
  fontSize: 15,
  fontWeight: '700',
  paddingHorizontal: 5,
},
filterScroll: {
  paddingBottom: 15,
  gap: 9,
},
filterChip: {
  paddingHorizontal: 15,
  paddingVertical: 9,
  borderRadius: 22,
  backgroundColor: '#22213A',
  borderWidth: 1,
  borderColor: '#403B5C',
},
activeFilterChip: {
  backgroundColor: '#7657D6',
  borderColor: '#987CF4',
},
filterChipText: {
  color: '#B8B4CE',
  fontFamily: 'Inter-Bold',
  fontSize: 11,
},
activeFilterChipText: {
  color: '#FFFFFF',
},

/* GAME LIST */
loadingBox: {
  alignItems: 'center',
  paddingVertical: 40,
},
loadingText: {
  color: '#B8B4CE',
  fontFamily: 'Inter',
  fontSize: 12,
  marginTop: 10,
},
gamesList: {
  gap: 13,
  marginBottom: 25,
},
gameRowCard: {
  padding: 17,
},
gameCardTop: {
  flexDirection: 'row',
  gap: 14,
  marginBottom: 14,
},
gameDetails: {
  flex: 1,
},
gameName: {
  color: '#F8F7FF',
  fontFamily: 'Inter-Bold',
  fontSize: 16,
  marginBottom: 5,
},
gameDesc: {
  color: '#B8B7D0',
  fontFamily: 'Inter',
  fontSize: 11,
  lineHeight: 17,
},
gameCardBottom: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'center',
  borderTopWidth: 1,
  borderTopColor: 'rgba(255,255,255,0.08)',
  paddingTop: 12,
},
gamePillsRow: {
  flexDirection: 'row',
  gap: 7,
},
gameMetaPill: {
  backgroundColor: '#292743',
  paddingHorizontal: 9,
  paddingVertical: 6,
  borderRadius: 8,
  borderWidth: 1,
  borderColor: '#454064',
},
gameMetaText: {
  color: '#9ADFF5',
  fontFamily: 'Inter-Bold',
  fontSize: 9,
},
gameCardButtons: {
  minWidth: 80,
},
emptyGamesBox: {
  alignItems: 'center',
  padding: 30,
  backgroundColor: '#202039',
  borderRadius: 20,
  borderWidth: 1,
  borderColor: '#393653',
  marginBottom: 22,
},
emptyGamesEmoji: {
  fontSize: 35,
  marginBottom: 9,
},
emptyGamesTitle: {
  color: '#F5F3FF',
  fontFamily: 'Inter-Bold',
  fontSize: 15,
  marginBottom: 5,
},
emptyGamesSubtitle: {
  color: '#AAA7C2',
  fontFamily: 'Inter',
  fontSize: 11,
},

/* ADMIN */
adminCard: {
  flexDirection: 'row',
  alignItems: 'center',
  backgroundColor: '#2C2345',
  borderWidth: 1,
  borderColor: '#68529A',
  borderRadius: 18,
  padding: 17,
  gap: 13,
  marginBottom: 15,
},
adminIcon: {
  fontSize: 25,
},
adminTitle: {
  color: '#F5F3FF',
  fontFamily: 'Inter-Bold',
  fontSize: 14,
},
adminDesc: {
  color: '#B7B1CC',
  fontFamily: 'Inter',
  fontSize: 11,
},
adminArrow: {
  color: '#9DEBFF',
  fontSize: 20,
  fontWeight: '700',
},

/* ABOUT */
aboutCard: {
  flexDirection: 'row',
  alignItems: 'flex-start',
  backgroundColor: '#202039',
  borderWidth: 1,
  borderColor: '#393653',
  borderRadius: 19,
  padding: 18,
  gap: 14,
  marginBottom: 22,
},
aboutContent: {
  flex: 1,
},
guideIcon: {
  fontSize: 25,
},
guideTitle: {
  color: '#F5F3FF',
  fontFamily: 'Inter-Bold',
  fontSize: 14,
},
guideDesc: {
  color: '#B8B5CE',
  fontFamily: 'Inter',
  fontSize: 11,
  lineHeight: 18,
  marginTop: 5,
},
aboutActions: {
  gap: 10,
  marginTop: 14,
},
guideArrow: {
  color: '#B7A1FF',
  fontFamily: 'Inter-Bold',
  fontSize: 10,
  letterSpacing: 0.3,
},
footerNote: {
  textAlign: 'center',
  color: '#77758F',
  fontFamily: 'Inter-Bold',
  fontSize: 9,
  letterSpacing: 1.2,
  marginTop: 10,
},

});
