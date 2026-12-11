import { Feather } from '@expo/vector-icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Share,
  Text,
  View,
} from 'react-native';
import { Colors, Spacing } from '../constants/theme';
import { useLanguage } from '../context/LanguageContext';
import { InfoCard, PageHeader, PageShell, SearchField, SectionHeader } from '../components/ui';
import { fetchHealthArticles } from '../services/patientService';
import { localizeArticle, localizeSpecialization } from '../utils/hindiContent';
import { matchesSearch } from '../utils/search';

export default function HealthArticlesScreen({ navigation }) {
  const { language, t } = useLanguage();
  const [articles, setArticles] = useState([]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const loadArticles = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      setArticles(await fetchHealthArticles());
    } catch (error) {
      setLoadError(error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadArticles();
  }, [loadArticles]);

  const categories = useMemo(
    () => ['All', ...new Set(articles.map((article) => article.category).filter(Boolean))],
    [articles],
  );
  const visibleArticles = articles.filter((article) => {
    const localized = localizeArticle(article, language);
    return (
      (category === 'All' || article.category === category) &&
      (matchesSearch(query, article.title, article.excerpt, article.category, article.author, article.content) ||
        matchesSearch(query, localized.title, localized.excerpt, localized.category, localized.author, localized.content))
    );
  });
  const shareArticle = (article) => {
    const localized = localizeArticle(article, language);
    return Share.share({
      title: localized.title,
      message: [localized.title, localized.excerpt || localized.content].filter(Boolean).join('\n\n'),
    });
  };

  return (
    <PageShell>
      <PageHeader
        navigation={navigation}
        eyebrow={language === 'hi' ? 'स्वास्थ्य और देखभाल' : 'HEALTH & WELLNESS'}
        title={t('serviceHealthArticles')}
        subtitle={language === 'hi' ? 'जीवन उपचार से उपयोगी स्वास्थ्य जानकारी और व्यावहारिक सलाह।' : 'Health information and practical guidance from Jivan Upchar.'}
      />
      <SearchField value={query} onChangeText={setQuery} placeholder={language === 'hi' ? 'लेख खोजें' : 'Search articles'} />
      <SectionHeader title={language === 'hi' ? 'विषय' : 'Topics'} />
      <View style={styles.categoryRow}>
        {categories.map((item) => (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: category === item }}
            key={item}
            onPress={() => setCategory(item)}
            style={[styles.categoryChip, category === item && styles.selectedCategory]}
          >
            <Text style={[styles.categoryText, category === item && styles.selectedCategoryText]}>
              {item === 'All' ? t('all') : localizeSpecialization(item, language)}
            </Text>
          </Pressable>
        ))}
      </View>

      <SectionHeader
        title={language === 'hi' ? 'नवीनतम लेख' : 'Latest articles'}
        action={language === 'hi' ? `${visibleArticles.length} लेख` : `${visibleArticles.length} articles`}
      />
      {loading ? (
        <InfoCard style={styles.stateCard}>
          <ActivityIndicator color={Colors.primary} />
          <Text style={styles.body}>{language === 'hi' ? 'स्वास्थ्य लेख लोड हो रहे हैं…' : 'Loading health articles…'}</Text>
        </InfoCard>
      ) : loadError ? (
        <InfoCard style={styles.stateCard}>
          <Text style={styles.errorText}>{loadError}</Text>
          <Pressable accessibilityRole="button" onPress={loadArticles} style={styles.retryButton}>
            <Text style={styles.linkText}>{t('tryAgain')}</Text>
          </Pressable>
        </InfoCard>
      ) : visibleArticles.length ? (
        visibleArticles.map((article) => {
          const localized = localizeArticle(article, language);
          return (
          <View key={article._id || article.slug} style={styles.articleCard}>
            {article.image ? (
              <View style={styles.articleImageFrame}>
                <Image source={{ uri: article.image }} style={styles.articleImage} />
              </View>
            ) : null}
            <Pressable accessibilityRole="button" onPress={() => navigation.navigate('HealthArticleDetails', { slug: article.slug })} style={({ pressed }) => [styles.articleContent, pressed && styles.pressed]}>
              <View style={styles.categoryBadge}>
                <Feather name="tag" size={11} color={Colors.accent} />
                <Text style={styles.articleCategory}>{localized.category || (language === 'hi' ? 'स्वास्थ्य' : 'Health')}</Text>
              </View>
              <Text style={styles.articleTitle}>{localized.title}</Text>
              {localized.excerpt ? <Text numberOfLines={2} style={styles.body}>{localized.excerpt}</Text> : null}
              <View style={styles.articleMeta}>
                <Feather name="user" size={12} color={Colors.primary} />
                <Text numberOfLines={1} style={styles.metaText}>{localized.author || t('brandName')}</Text>
                <Feather name="clock" size={12} color={Colors.warning} />
                <Text style={styles.readTime}>{localized.readTime || (language === 'hi' ? '5 मिनट पढ़ें' : '5 min read')}</Text>
              </View>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={`Share ${localized.title}`} hitSlop={8} onPress={() => shareArticle(article)} style={({ pressed }) => [styles.shareButton, pressed && styles.pressed]}>
              <Feather name="share-2" size={17} color={Colors.primary} />
            </Pressable>
          </View>
          );
        })
      ) : (
        <InfoCard>
          <Text style={styles.body}>{language === 'hi' ? 'इस खोज से कोई लेख नहीं मिला।' : 'No articles match this search.'}</Text>
        </InfoCard>
      )}
    </PageShell>
  );
}

const styles = StyleSheet.create({
  categoryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  categoryChip: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  selectedCategory: { backgroundColor: Colors.primaryLight, borderColor: Colors.primary },
  categoryText: { color: Colors.textSecondary, fontSize: 12, fontWeight: '600' },
  selectedCategoryText: { color: Colors.primaryDark },
  articleCard: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.md,
    overflow: 'hidden',
    minHeight: 108,
    padding: Spacing.sm,
  },
  articleImageFrame: { alignItems: 'center', backgroundColor: Colors.primaryLight, borderColor: Colors.profileBorder, borderRadius: 14, borderWidth: 2, height: 76, justifyContent: 'center', overflow: 'hidden', width: 76 },
  articleImage: { borderRadius: 10, height: 68, width: 68 },
  articleContent: { flex: 1 },
  shareButton: { alignItems: 'center', alignSelf: 'flex-start', backgroundColor: Colors.accentLight, borderColor: Colors.border, borderRadius: 11, borderWidth: 1, height: 36, justifyContent: 'center', width: 36 },
  categoryBadge: { alignSelf: 'flex-start', alignItems: 'center', backgroundColor: Colors.accentLight, borderRadius: 99, flexDirection: 'row', gap: 5, paddingHorizontal: Spacing.sm, paddingVertical: 4 },
  articleCategory: { color: Colors.accent, fontSize: 10, fontWeight: '800', textTransform: 'uppercase' },
  articleTitle: { color: Colors.text, fontSize: 14, fontWeight: '700', marginVertical: 4 },
  body: { color: Colors.textSecondary, fontSize: 12, lineHeight: 18 },
  articleMeta: { alignItems: 'center', flexDirection: 'row', gap: 5, marginTop: 7 },
  metaText: { color: Colors.textLight, flex: 1, fontSize: 10 },
  readTime: { color: Colors.textSecondary, fontSize: 10, fontWeight: '600' },
  stateCard: { alignItems: 'center', gap: Spacing.sm },
  errorText: { color: Colors.error, fontSize: 12, textAlign: 'center' },
  retryButton: { padding: Spacing.sm },
  linkText: { color: Colors.primary, fontSize: 13, fontWeight: '700' },
  pressed: { opacity: 0.78 },
});
