import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Colors, Spacing } from '../constants/theme';
import { useLanguage } from '../context/LanguageContext';
import { PageHeader, PageShell } from '../components/ui';
import { fetchHealthArticle } from '../services/patientService';
import { localizeArticle } from '../utils/hindiContent';

function stripHtml(content) {
  return String(content || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|h[1-6]|li|div|section)>/gi, '\n\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export default function HealthArticleDetailsScreen({ navigation, route }) {
  const { language, t } = useLanguage();
  const slug = route.params?.slug;
  const [article, setArticle] = useState(route.params?.article || null);
  const [loading, setLoading] = useState(Boolean(slug));
  const [error, setError] = useState('');
  const localizedArticle = localizeArticle(article, language);
  const shareArticle = () => Share.share({ title: localizedArticle?.title, message: [localizedArticle?.title, localizedArticle?.excerpt || stripHtml(localizedArticle?.content)].filter(Boolean).join('\n\n') });

  useEffect(() => {
    let active = true;
    if (!slug) {
      setLoading(false);
      return () => { active = false; };
    }

    setLoading(true);
    setError('');
    fetchHealthArticle(slug)
      .then((result) => {
        if (active) setArticle(result);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [slug]);

  return (
    <PageShell>
      <PageHeader
        navigation={navigation}
        eyebrow={localizedArticle?.category || (language === 'hi' ? 'स्वास्थ्य लेख' : 'HEALTH ARTICLE')}
        title={localizedArticle?.title || (loading ? (language === 'hi' ? 'लेख लोड हो रहा है' : 'Loading article') : (language === 'hi' ? 'लेख उपलब्ध नहीं' : 'Article unavailable'))}
        subtitle={localizedArticle ? `${localizedArticle.author || t('brandName')} · ${localizedArticle.readTime || (language === 'hi' ? '5 मिनट पढ़ें' : '5 min read')}` : undefined}
      />
      {loading ? (
        <ActivityIndicator color={Colors.primary} />
      ) : error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : localizedArticle ? (
        <>
          <Pressable accessibilityRole="button" accessibilityLabel="Share this article" onPress={shareArticle} style={styles.shareButton}><Feather name="share-2" size={16} color={Colors.primary} /><Text style={styles.shareText}>{language === 'hi' ? 'लेख साझा करें' : 'Share article'}</Text></Pressable>
          {localizedArticle.image ? <Image source={{ uri: localizedArticle.image }} style={styles.heroImage} /> : null}
          <Text style={styles.excerpt}>{localizedArticle.excerpt}</Text>
          <View style={styles.contentCard}>
            <Text style={styles.content}>{stripHtml(localizedArticle.content)}</Text>
          </View>
          {localizedArticle.doctorTip ? (
            <View style={styles.tipCard}>
              <Text style={styles.tipHeading}>{language === 'hi' ? 'डॉक्टर की सलाह' : 'Doctor’s tip'}</Text>
              <Text style={styles.tipText}>{localizedArticle.doctorTip}</Text>
            </View>
          ) : null}
          <Text style={styles.disclaimer}>
            {language === 'hi'
              ? 'यह लेख सामान्य जानकारी के लिए है और यह डॉक्टर की सलाह का विकल्प नहीं है।'
              : 'This article is for general information and is not a substitute for professional medical advice.'}
          </Text>
        </>
      ) : (
        <Text style={styles.errorText}>{language === 'hi' ? 'यह लेख नहीं मिला।' : 'This article could not be found.'}</Text>
      )}
    </PageShell>
  );
}

const styles = StyleSheet.create({
  heroImage: { borderRadius: 16, height: 210, marginBottom: Spacing.lg, width: '100%' },
  shareButton: { alignItems: 'center', alignSelf: 'flex-end', backgroundColor: Colors.primaryLight, borderRadius: 12, flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.md, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm },
  shareText: { color: Colors.primaryDark, fontSize: 12, fontWeight: '700' },
  excerpt: { color: Colors.textSecondary, fontSize: 15, fontWeight: '600', lineHeight: 23, marginBottom: Spacing.lg },
  contentCard: { backgroundColor: Colors.surface, borderColor: Colors.border, borderRadius: 16, borderWidth: 1, padding: Spacing.lg },
  content: { color: Colors.text, fontSize: 14, lineHeight: 22 },
  tipCard: { backgroundColor: Colors.accentLight, borderRadius: 14, marginTop: Spacing.md, padding: Spacing.lg },
  tipHeading: { color: Colors.primaryDark, fontSize: 14, fontWeight: '800', marginBottom: Spacing.xs },
  tipText: { color: Colors.textSecondary, fontSize: 13, lineHeight: 20 },
  disclaimer: { color: Colors.textLight, fontSize: 11, lineHeight: 16, marginTop: Spacing.lg },
  errorText: { color: Colors.error, fontSize: 13 },
});
