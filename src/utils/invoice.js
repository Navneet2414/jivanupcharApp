import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import * as SecureStore from 'expo-secure-store';
import * as IntentLauncher from 'expo-intent-launcher';
import { Asset } from 'expo-asset';
import { Alert, Platform } from 'react-native';

const DOWNLOADED_SLIPS_KEY = 'jivanupchar.downloadedSlips';

async function hasDownloadedBefore(slipKey) {
  try {
    const raw = await SecureStore.getItemAsync(DOWNLOADED_SLIPS_KEY);
    if (!raw) return false;
    const list = JSON.parse(raw);
    return Array.isArray(list) && list.includes(slipKey);
  } catch {
    return false;
  }
}

async function markDownloaded(slipKey) {
  try {
    const raw = await SecureStore.getItemAsync(DOWNLOADED_SLIPS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const next = Array.isArray(list)
      ? (list.includes(slipKey) ? list : [...list.slice(-49), slipKey])
      : [slipKey];
    await SecureStore.setItemAsync(DOWNLOADED_SLIPS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors.
  }
}

function confirmRedownload(fileName, isHi) {
  return new Promise((resolve) => {
    Alert.alert(
      isHi ? 'पहले से डाउनलोड है' : 'Already downloaded',
      isHi
        ? `आप यह PDF (${fileName}) पहले ही डाउनलोड कर चुके हैं। क्या आप इसे फिर से डाउनलोड करना चाहते हैं?`
        : `You have already downloaded ${fileName}. Do you want to download it again?`,
      [
        { text: isHi ? 'रद्द करें' : 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        { text: isHi ? 'फिर से डाउनलोड करें' : 'Download again', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

const escapeHtml = (value) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

async function loadLogoDataUrl() {
  try {
    const logo = Asset.fromModule(require('../../assets/logo.png'));
    await logo.downloadAsync();
    const uri = logo.localUri || logo.uri;
    if (!uri) return '';
    const encoding = FileSystem.EncodingType?.Base64 || 'base64';
    const logoBase64 = await FileSystem.readAsStringAsync(uri, { encoding });
    return logoBase64 ? `data:image/png;base64,${logoBase64}` : '';
  } catch {
    return '';
  }
}

async function saveOrSharePdf(html, filePrefix, safeId, dialogTitle, alertTitle, isHi = false) {
  const cleanId = String(safeId || Date.now()).replace(/[^a-z0-9-_]/gi, '-').slice(0, 48);
  const baseName = `${filePrefix}-${cleanId}`;
  const fileName = `${baseName}.pdf`;

  if (await hasDownloadedBefore(baseName)) {
    const proceed = await confirmRedownload(fileName, isHi);
    if (!proceed) {
      return { uri: '', saved: false, cancelled: true };
    }
  }

  const { uri, base64 } = await Print.printToFileAsync({ html, base64: true });
  if (!uri && !base64) {
    throw new Error('Could not generate PDF file.');
  }

  const encoding = FileSystem.EncodingType?.Base64 || 'base64';
  const candidates = [];

  if (base64) {
    for (const dir of [FileSystem.documentDirectory, FileSystem.cacheDirectory]) {
      if (!dir) continue;
      try {
        const target = `${dir}${fileName}`;
        await FileSystem.writeAsStringAsync(target, base64, { encoding });
        candidates.push(target);
      } catch {
        // Ignore directory if unwritable.
      }
    }
  }
  if (uri) {
    candidates.push(uri);
  }

  const sharePdf = async () => {
    if (await Sharing.isAvailableAsync()) {
      for (const candidateUri of candidates) {
        try {
          await Sharing.shareAsync(candidateUri, {
            mimeType: 'application/pdf',
            dialogTitle: dialogTitle || fileName,
            UTI: 'com.adobe.pdf',
          });
          return;
        } catch {
          // Try next candidate URI.
        }
      }
    }
    throw new Error('Sharing is not available for this file.');
  };

  const openPdfDirectly = async (savedDestination = '') => {
    if (Platform.OS === 'android') {
      const viewTargets = [];
      for (const candidateUri of candidates) {
        try {
          const contentUri = await FileSystem.getContentUriAsync(candidateUri);
          if (contentUri) viewTargets.push(contentUri);
        } catch {
          // Ignore unresolvable URI.
        }
      }
      if (savedDestination) {
        viewTargets.push(savedDestination);
      }

      for (const targetUri of viewTargets) {
        try {
          await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
            data: targetUri,
            flags: 1,
            type: 'application/pdf',
          });
          return;
        } catch {
          // Try next content URI.
        }
      }
    }

    await sharePdf();
  };

  if (Platform.OS === 'android' && base64 && FileSystem.StorageAccessFramework?.requestDirectoryPermissionsAsync) {
    try {
      const permission = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
      if (permission?.granted) {
        const destination = await FileSystem.StorageAccessFramework.createFileAsync(
          permission.directoryUri,
          baseName,
          'application/pdf',
        );
        await FileSystem.writeAsStringAsync(destination, base64, { encoding });
        await markDownloaded(baseName);
        const shareSupported = await Sharing.isAvailableAsync();
        Alert.alert(
          alertTitle,
          isHi
            ? `${fileName} आपके चुने गए फ़ोल्डर में सेव हो गई है।`
            : `${fileName} has been downloaded to your selected folder.`,
          [
            { text: isHi ? 'ठीक है' : 'Done' },
            ...(shareSupported
              ? [{
                text: isHi ? 'शेयर करें' : 'Share',
                onPress: () => {
                  sharePdf().catch((err) => {
                    Alert.alert(isHi ? 'शेयर नहीं हो सका' : 'Cannot share PDF', err?.message || 'Unable to share PDF.');
                  });
                },
              }]
              : []),
            {
              text: isHi ? 'PDF खोलें' : 'Open PDF',
              onPress: () => {
                openPdfDirectly(destination).catch((err) => {
                  Alert.alert(isHi ? 'PDF नहीं खुल सकी' : 'Cannot open PDF', err?.message || 'Unable to open PDF.');
                });
              },
            },
          ],
        );
        return { uri: destination, saved: true };
      }
    } catch {
      // Fall back to Share/Open below if folder access is cancelled or unavailable.
    }
  }

  try {
    await sharePdf();
  } catch {
    await openPdfDirectly();
  }
  await markDownloaded(baseName);
  return { uri: candidates[0] || uri, saved: false };
}

function buildDocumentHtml({
  logoDataUrl,
  isHi,
  tagline,
  statusText,
  title,
  refCode,
  summaryLeftLabel,
  summaryLeftTitle,
  summaryLeftSub,
  summaryRightLabel,
  summaryRightTitle,
  summaryRightSub,
  rows,
  extraSectionHtml = '',
  footerNote,
}) {
  const positiveThoughtsEn = [
    '“Good health brings happiness and strength to every day. Stay positive, follow your care plan, and brighter, healthier days are ahead!”',
    '“A healthy body and a peaceful mind are life’s greatest blessings. Rest well, eat fresh food, and keep smiling!”',
    '“Every small step toward care brings you closer to good health. Stay hopeful and take good care of yourself!”',
  ];
  const positiveThoughtsHi = [
    '“अच्छा स्वास्थ्य जीवन का सबसे बड़ा सुख है। खुश रहें, समय पर दवा लें और अपना ख्याल रखें—आप जल्द ही पूरी तरह स्वस्थ होंगे!”',
    '“स्वस्थ शरीर और शांत मन जीवन की सबसे बड़ी ताकत हैं। ताज़ा भोजन खाएं, पूरा आराम करें और हमेशा मुस्कुराते रहें!”',
    '“सेहत के लिए उठाया गया हर छोटा कदम आपको स्वस्थ जीवन के करीब लाता है। सकारात्मक रहें और अपना ध्यान रखें!”',
  ];
  const seed = String(refCode || '').split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const thoughts = isHi ? positiveThoughtsHi : positiveThoughtsEn;
  const quoteText = thoughts[seed % thoughts.length];

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  @page {
    size: A4;
    margin: 12mm;
    @bottom-right {
      content: "Page " counter(page) " of " counter(pages);
      font-size: 10px;
      color: #64746f;
    }
  }
  * { box-sizing: border-box; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    color: #172b27;
    margin: 0;
    padding: 8px;
    background: #ffffff;
  }
  .sheet {
    position: relative;
    min-height: 980px;
    padding: 22px 24px 54px 24px;
    background: #ffffff;
    border: 2px solid #0f766e;
    border-radius: 16px;
    box-shadow: inset 0 0 0 4px #f0fdfa;
  }
  .watermarkLayer {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 0;
    pointer-events: none;
  }
  .watermarkImg {
    width: 340px;
    height: 340px;
    object-fit: contain;
    opacity: 0.14;
  }
  .page {
    position: relative;
    z-index: 2;
  }
  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 2px solid #0f766e;
    padding-bottom: 14px;
    margin-bottom: 18px;
    padding-top: 8px;
  }
  .brandRow {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .logo {
    height: 58px;
    width: 58px;
    object-fit: contain;
    border-radius: 12px;
    border: 1px solid #d9e7e3;
    padding: 3px;
    background: #ffffff;
  }
  .brand {
    color: #0f766e;
    font-size: 21px;
    font-weight: 800;
    letter-spacing: 0.3px;
  }
  .tagline {
    color: #64746f;
    font-size: 12px;
    margin-top: 2px;
  }
  .badge {
    background: #e6f5f2;
    color: #0f766e;
    border: 1.5px solid #5eead4;
    border-radius: 999px;
    padding: 7px 16px;
    font-size: 12px;
    font-weight: 800;
    print-color-adjust: exact;
    -webkit-print-color-adjust: exact;
  }
  .titleRow {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    margin-bottom: 16px;
  }
  h1 {
    font-size: 24px;
    margin: 0;
    color: #115e59;
  }
  .slipRef {
    font-size: 13px;
    color: #0f766e;
    font-weight: 700;
    background: #f0fdfa;
    padding: 4px 10px;
    border-radius: 8px;
    border: 1px solid #ccfbf1;
    print-color-adjust: exact;
    -webkit-print-color-adjust: exact;
  }
  .summaryGrid {
    display: flex;
    gap: 12px;
    margin-bottom: 18px;
  }
  .summaryCard {
    flex: 1;
    background: rgba(240, 253, 250, 0.58);
    border: 1.5px solid #99f6e4;
    border-radius: 12px;
    padding: 14px 16px;
    print-color-adjust: exact;
    -webkit-print-color-adjust: exact;
  }
  .summaryLabel {
    font-size: 10px;
    color: #0f766e;
    text-transform: uppercase;
    letter-spacing: 0.6px;
    font-weight: 800;
  }
  .summaryDoc {
    font-size: 16px;
    font-weight: 800;
    color: #115e59;
    margin-top: 4px;
  }
  .summarySub {
    font-size: 12px;
    color: #475569;
    margin-top: 3px;
  }
  .table {
    border: 1.5px solid #cbe2dc;
    border-radius: 12px;
    overflow: hidden;
    background: rgba(255, 255, 255, 0.45);
  }
  .row {
    border-bottom: 1px solid #dfece8;
    display: flex;
    justify-content: space-between;
    gap: 18px;
    padding: 12px 18px;
    font-size: 13px;
  }
  .row:nth-child(even) {
    background: rgba(240, 253, 250, 0.38);
  }
  .row:last-child {
    border-bottom: none;
  }
  .label {
    color: #475569;
    font-weight: 600;
  }
  .value {
    font-weight: 700;
    text-align: right;
    max-width: 62%;
    word-break: break-word;
    color: #0f172a;
  }
  .itemsSection {
    margin-top: 16px;
    border: 1.5px solid #cbe2dc;
    border-radius: 12px;
    overflow: hidden;
    background: rgba(255, 255, 255, 0.45);
  }
  .itemsHeader {
    background: #f0fdfa;
    padding: 10px 16px;
    font-size: 12px;
    font-weight: 800;
    color: #115e59;
    border-bottom: 1px solid #d9e7e3;
    print-color-adjust: exact;
    -webkit-print-color-adjust: exact;
  }
  .quoteBox {
    margin-top: 22px;
    padding: 14px 18px;
    background: #f0fdfa;
    border-left: 4px solid #0f766e;
    border-radius: 10px;
    text-align: center;
    print-color-adjust: exact;
    -webkit-print-color-adjust: exact;
  }
  .quoteText {
    font-size: 13px;
    font-weight: 800;
    color: #115e59;
    line-height: 1.5;
  }
  .footer {
    color: #64746f;
    font-size: 11.5px;
    line-height: 1.6;
    margin-top: 16px;
    padding-top: 12px;
    border-top: 1px dashed #cbd5e1;
    display: flex;
    justify-content: space-between;
    gap: 16px;
  }
  .pageNumberBar {
    position: absolute;
    left: 24px;
    right: 24px;
    bottom: 16px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-top: 1px solid #dfece8;
    padding-top: 8px;
    font-size: 11px;
    color: #64746f;
    font-weight: 600;
  }
</style>
</head>
<body>
  <div class="sheet">
    ${logoDataUrl ? `<div class="watermarkLayer"><img class="watermarkImg" src="${logoDataUrl}" alt="" /></div>` : ''}
    <main class="page">
      <div class="header">
        <div class="brandRow">
          ${logoDataUrl ? `<img class="logo" src="${logoDataUrl}" alt="Jivan Upchar logo" />` : ''}
          <div>
            <div class="brand">${isHi ? 'जीवन उपचार (Jivan Upchar)' : 'Jivan Upchar'}</div>
            <div class="tagline">${escapeHtml(tagline)}</div>
          </div>
        </div>
        <div class="badge">${escapeHtml(statusText)}</div>
      </div>

      <div class="titleRow">
        <h1>${escapeHtml(title)}</h1>
        <div class="slipRef">#${escapeHtml(refCode)}</div>
      </div>

      <div class="summaryGrid">
        <div class="summaryCard">
          <div class="summaryLabel">${escapeHtml(summaryLeftLabel)}</div>
          <div class="summaryDoc">${escapeHtml(summaryLeftTitle)}</div>
          <div class="summarySub">${escapeHtml(summaryLeftSub)}</div>
        </div>
        <div class="summaryCard">
          <div class="summaryLabel">${escapeHtml(summaryRightLabel)}</div>
          <div class="summaryDoc">${escapeHtml(summaryRightTitle)}</div>
          <div class="summarySub">${escapeHtml(summaryRightSub)}</div>
        </div>
      </div>

      <div class="table">
        ${rows.map(([label, value]) => `<div class="row"><span class="label">${escapeHtml(label)}</span><span class="value">${escapeHtml(value)}</span></div>`).join('')}
      </div>

      ${extraSectionHtml}

      <div class="quoteBox">
        <div class="quoteText">${escapeHtml(quoteText)}</div>
      </div>

      <div class="footer">
        <div>${escapeHtml(footerNote)}</div>
        <div style="white-space:nowrap;font-weight:800;color:#0f766e;">Jivan Upchar</div>
      </div>
    </main>
    <div class="pageNumberBar">
      <span>${isHi ? 'जीवन उपचार · आधिकारिक दस्तावेज़' : 'Jivan Upchar · Official Document'}</span>
      <span>${isHi ? 'पृष्ठ 1 / 1' : 'Page 1 of 1'}</span>
    </div>
  </div>
</body>
</html>`;
}

export async function saveAppointmentSlip(appointment, user, language = 'en') {
  if (!appointment) {
    throw new Error('Appointment details are missing.');
  }

  const logoDataUrl = await loadLogoDataUrl();
  const slipId = String(appointment._id || Date.now()).slice(-8).toUpperCase();
  const isHi = language === 'hi';
  const fee = Number(appointment.consultationFee ?? appointment.paidAmount ?? 0);
  const feeDisplay = fee > 0 ? `₹${fee}` : (isHi ? 'क्लिनिक पर देय' : 'Pay at clinic');
  const statusRaw = String(appointment.status || 'confirmed').toLowerCase();
  const statusText = statusRaw === 'cancelled'
    ? (isHi ? 'रद्द (Cancelled)' : 'Cancelled')
    : statusRaw === 'completed'
      ? (isHi ? 'पूर्ण (Completed)' : 'Completed')
      : (isHi ? 'पुष्ट (Confirmed)' : 'Confirmed');

  const rows = [
    [isHi ? 'अपॉइंटमेंट नंबर' : 'Appointment ID', `JU-${slipId}`],
    [isHi ? 'डॉक्टर का नाम' : 'Doctor Name', appointment.doctorName || '—'],
    [isHi ? 'विशेषज्ञता' : 'Specialization', appointment.specialization || '—'],
    [isHi ? 'क्लिनिक / शहर' : 'Clinic / City', [appointment.doctorClinic, appointment.doctorCity].filter(Boolean).join(', ')],
    [isHi ? 'सदस्य का नाम' : 'Member Name', appointment.patientName || user?.name || '—'],
    [isHi ? 'उम्र / लिंग' : 'Age / Gender', [appointment.patientAge ? `${appointment.patientAge} ${isHi ? 'वर्ष' : 'yrs'}` : '', appointment.patientGender].filter(Boolean).join(' · ')],
    [isHi ? 'मोबाइल नंबर' : 'Phone', appointment.patientNumber || user?.phone || '—'],
    [isHi ? 'अपॉइंटमेंट की तारीख' : 'Appointment Date', appointment.appointmentDate || '—'],
    [isHi ? 'परामर्श प्रकार' : 'Consultation Type', appointment.consultationType || 'Clinic Visit'],
    [isHi ? 'विज़िट प्रकार' : 'Visit Mode', appointment.appointmentTime || 'Walk-in'],
    [isHi ? 'परामर्श शुल्क' : 'Consultation Fee', feeDisplay],
    [isHi ? 'भुगतान स्थिति' : 'Payment Status', appointment.paymentStatus || 'unpaid'],
    [isHi ? 'लक्षण' : 'Symptoms', appointment.symptoms || ''],
  ].filter(([, value]) => value && value !== 'N/A');

  const html = buildDocumentHtml({
    logoDataUrl,
    isHi,
    tagline: isHi ? 'आधिकारिक अपॉइंटमेंट पर्ची' : 'Official Appointment Slip',
    statusText,
    title: isHi ? 'अपॉइंटमेंट पर्ची' : 'Appointment Slip',
    refCode: `JU-${slipId}`,
    summaryLeftLabel: isHi ? 'डॉक्टर' : 'Doctor',
    summaryLeftTitle: appointment.doctorName || 'Doctor',
    summaryLeftSub: appointment.specialization || '',
    summaryRightLabel: isHi ? 'तारीख एवं शुल्क' : 'Date & Fee',
    summaryRightTitle: appointment.appointmentDate || '—',
    summaryRightSub: `${feeDisplay} · ${appointment.consultationType || 'Clinic Visit'}`,
    rows,
    footerNote: isHi
      ? 'कृपया निर्धारित समय से 15 मिनट पहले क्लिनिक पहुंचें। यदि उपलब्ध हो, तो कृपया इस अपॉइंटमेंट पर्ची के साथ अपने पिछले परामर्श के पर्चे और जांच रिपोर्ट अवश्य साथ लाएं।'
      : 'Please arrive 15 minutes prior to your scheduled consultation. Kindly bring this appointment slip along with any previous consultation records, prescriptions, or diagnostic reports, if available.',
  });

  return saveOrSharePdf(
    html,
    'Jivan-Upchar-Appointment-Slip',
    slipId,
    `Appointment Slip JU-${slipId}`,
    isHi ? 'अपॉइंटमेंट पर्ची सेव हो गई' : 'Appointment slip saved',
    isHi,
  );
}

export async function saveLabBookingSlip(booking, user, language = 'en') {
  if (!booking) {
    throw new Error('Lab booking details are missing.');
  }

  const logoDataUrl = await loadLogoDataUrl();
  const slipId = String(booking._id || Date.now()).slice(-8).toUpperCase();
  const isHi = language === 'hi';
  const amount = Number(booking.totalAmount ?? 0);
  const amountDisplay = `₹${amount}`;
  const statusText = String(booking.status || 'Confirmed');
  const fullAddress = [booking.address, booking.city, booking.state, booking.pincode].filter(Boolean).join(', ');

  const rows = [
    [isHi ? 'लैब बुकिंग नंबर' : 'Lab Booking ID', `LAB-${slipId}`],
    [isHi ? 'जांच का नाम' : 'Test / Package Name', booking.testName || '—'],
    [isHi ? 'सदस्य का नाम' : 'Member Name', booking.patientName || user?.name || '—'],
    [isHi ? 'उम्र / लिंग' : 'Age / Gender', [booking.patientAge ? `${booking.patientAge} ${isHi ? 'वर्ष' : 'yrs'}` : '', booking.patientGender].filter(Boolean).join(' · ')],
    [isHi ? 'मोबाइल नंबर' : 'Phone', booking.patientPhone || user?.phone || '—'],
    [isHi ? 'कलेक्शन तरीका' : 'Collection Type', booking.bookingType || 'Home Collection'],
    [isHi ? 'तारीख और समय' : 'Date & Time', [booking.bookingDate, booking.bookingTime].filter(Boolean).join(' · ')],
    [isHi ? 'पता' : 'Address', fullAddress],
    [isHi ? 'कुल राशि' : 'Total Amount', amountDisplay],
    [isHi ? 'भुगतान स्थिति' : 'Payment Status', booking.paymentStatus || 'Pending'],
  ].filter(([, value]) => value && value !== 'N/A');

  const html = buildDocumentHtml({
    logoDataUrl,
    isHi,
    tagline: isHi ? 'लैब जांच बुकिंग पर्ची' : 'Diagnostic Lab Booking Slip',
    statusText,
    title: isHi ? 'लैब बुकिंग पर्ची' : 'Lab Booking Slip',
    refCode: `LAB-${slipId}`,
    summaryLeftLabel: isHi ? 'जांच / पैकेज' : 'Diagnostic Test',
    summaryLeftTitle: booking.testName || 'Lab Test',
    summaryLeftSub: booking.bookingType || 'Home Collection',
    summaryRightLabel: isHi ? 'तारीख एवं राशि' : 'Schedule & Amount',
    summaryRightTitle: booking.bookingDate || '—',
    summaryRightSub: `${booking.bookingTime || ''} · ${amountDisplay}`,
    rows,
    footerNote: isHi
      ? 'कृपया सैंपल कलेक्शन से पहले जांच से जुड़े निर्देशों (जैसे खाली पेट रहना) का पालन करें।'
      : 'Please follow any test preparation instructions (such as fasting) prior to sample collection.',
  });

  return saveOrSharePdf(
    html,
    'Jivan-Upchar-Lab-Slip',
    slipId,
    `Lab Slip LAB-${slipId}`,
    isHi ? 'लैब पर्ची सेव हो गई' : 'Lab slip saved',
    isHi,
  );
}

export async function saveMedicineOrderSlip(order, user, language = 'en') {
  if (!order) {
    throw new Error('Medicine order details are missing.');
  }

  const logoDataUrl = await loadLogoDataUrl();
  const slipId = String(order.orderId || order._id || Date.now()).slice(-10).toUpperCase();
  const isHi = language === 'hi';
  const amount = Number(order.totalAmount ?? order.subtotal ?? 0);
  const amountDisplay = `₹${amount.toFixed(2)}`;
  const statusText = String(order.orderStatus || 'Placed');
  const customer = order.customer || {};
  const fullAddress = [customer.address, customer.city, customer.state, customer.pincode].filter(Boolean).join(', ');
  const items = Array.isArray(order.items) ? order.items : [];

  const rows = [
    [isHi ? 'ऑर्डर नंबर' : 'Order ID', order.orderId || slipId],
    [isHi ? 'फार्मेसी स्टोर' : 'Pharmacy Store', order.storeName || 'Jivan Upchar Pharmacy'],
    [isHi ? 'ग्राहक का नाम' : 'Customer Name', customer.name || user?.name || '—'],
    [isHi ? 'मोबाइल नंबर' : 'Phone', customer.phone || user?.phone || '—'],
    [isHi ? 'डिलीवरी पता' : 'Delivery Address', fullAddress],
    [isHi ? 'भुगतान तरीका' : 'Payment Method', order.paymentMethod || 'Cash on Delivery'],
    [isHi ? 'भुगतान स्थिति' : 'Payment Status', order.paymentStatus || 'Pending'],
    [isHi ? 'ट्रैकिंग आईडी' : 'Tracking ID', order.deliveryAgent?.trackingId || ''],
    [isHi ? 'कुल राशि' : 'Total Amount', amountDisplay],
  ].filter(([, value]) => value && value !== 'N/A');

  const extraSectionHtml = items.length ? `
    <div class="itemsSection">
      <div class="itemsHeader">${isHi ? 'दवाइयों का विवरण' : 'Ordered Medicines'}</div>
      ${items.map((item) => `
        <div class="row">
          <span class="label">${escapeHtml(item.name)} × ${escapeHtml(item.quantity || 1)}${item.packSize ? ` (${escapeHtml(item.packSize)})` : ''}</span>
          <span class="value">₹${(Number(item.price || 0) * Number(item.quantity || 1)).toFixed(2)}</span>
        </div>
      `).join('')}
    </div>
  ` : '';

  const html = buildDocumentHtml({
    logoDataUrl,
    isHi,
    tagline: isHi ? 'फार्मेसी ऑर्डर रसीद' : 'Pharmacy Order Receipt',
    statusText,
    title: isHi ? 'दवाई ऑर्डर पर्ची' : 'Medicine Order Slip',
    refCode: slipId,
    summaryLeftLabel: isHi ? 'फार्मेसी' : 'Pharmacy',
    summaryLeftTitle: order.storeName || 'Jivan Upchar Pharmacy',
    summaryLeftSub: `${items.length} ${isHi ? 'दवाइयां' : 'items'}`,
    summaryRightLabel: isHi ? 'कुल राशि' : 'Total Amount',
    summaryRightTitle: amountDisplay,
    summaryRightSub: order.paymentMethod || 'Cash on Delivery',
    rows,
    extraSectionHtml,
    footerNote: isHi
      ? 'दवाई प्राप्त करते समय पैकेट की सील और एक्सपायरी तिथि अवश्य जांच लें।'
      : 'Please verify medicine packaging and expiry dates upon delivery.',
  });

  return saveOrSharePdf(
    html,
    'Jivan-Upchar-Medicine-Slip',
    slipId,
    `Medicine Order ${slipId}`,
    isHi ? 'ऑर्डर पर्ची सेव हो गई' : 'Order slip saved',
    isHi,
  );
}

export async function savePaymentInvoice(payment, user) {
  if (String(payment?.status || '').toLowerCase() !== 'paid') {
    throw new Error('An invoice is available after a payment is completed.');
  }

  const invoiceNumber = payment.receipt || payment.orderId || payment._id;
  const paidOn = payment.createdAt
    ? new Date(payment.createdAt).toLocaleDateString()
    : '—';
  const amount = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: payment.currency || 'INR',
  }).format(Number(payment.amount || 0));
  const rows = [
    ['Invoice number', invoiceNumber],
    ['Paid by', user?.name || user?.email],
    ['Service', payment.serviceType],
    ['Payment reference', payment.razorpayPaymentId || payment.orderId],
    ['Payment date', paidOn],
    ['Payment status', 'Paid'],
  ].filter(([, value]) => value);

  const logoDataUrl = await loadLogoDataUrl();
  const html = buildDocumentHtml({
    logoDataUrl,
    isHi: false,
    tagline: 'Official Payment Invoice',
    statusText: 'Paid',
    title: 'Payment Invoice',
    refCode: String(invoiceNumber),
    summaryLeftLabel: 'Service',
    summaryLeftTitle: payment.serviceType || 'Healthcare Service',
    summaryLeftSub: user?.name || user?.email || '',
    summaryRightLabel: 'Amount Paid',
    summaryRightTitle: amount,
    summaryRightSub: paidOn,
    rows,
    footerNote: 'This invoice confirms the payment recorded by Jivan Upchar. Please keep it for your records.',
  });

  return saveOrSharePdf(html, 'Jivan-Upchar-Invoice', invoiceNumber, `Invoice ${invoiceNumber}`, 'Invoice saved');
}
