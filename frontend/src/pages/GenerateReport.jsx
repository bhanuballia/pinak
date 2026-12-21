import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { getSearchOptions } from "../utils/searchConfig";
import PlaceAutocomplete from "../components/PlaceAutocomplete";
import ReportPreview from "../components/ReportPreview";
import LanguageSwitcher from "../components/LanguageSwitcher";
import FallingFlowers from "../components/FallingFlowers";

import { createReport, fetchTimezones, fetchReportData, fetchShodashottari, fetchChaturshitisama, saveProfileToDB, fetchSavedProfiles, fetchProfileById } from "../services/api";
import ZodiacChart from "../components/ZodiacChart";
import { X, Edit } from "lucide-react";

const formatOffset = (offset) => {
  if (typeof offset !== "number" || Number.isNaN(offset)) return "";
  const sign = offset >= 0 ? "+" : "-";
  const abs = Math.abs(offset);
  const hours = Math.floor(abs);
  const minutes = Math.round((abs - hours) * 60);
  const hh = String(hours).padStart(2, "0");
  const mm = String(minutes).padStart(2, "0");
  return `UTC${sign}${hh}:${mm}`;
};

export default function GenerateReport() {
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const [date, setDate] = useState(""); // YYYY-MM-DD
  const [time, setTime] = useState(""); // HH:MM
  const [tzOffset, setTzOffset] = useState(5.5); // default IST
  const [latLon, setLatLon] = useState(null); // { lat, lon, display_name, timezone, tz_offset_hours }
  const [style, setStyle] = useState("minimal"); // legacy, mapped to detailed backend
  const [languageMode, setLanguageMode] = useState("english"); // "english"|"hindi"|"bilingual"
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reportFileUrl, setReportFileUrl] = useState(null);
  const [error, setError] = useState(null);
  const [gender, setGender] = useState("Male");
  const [reportData, setReportData] = useState(null);
  const [timezones, setTimezones] = useState([]);
  const [customTimezone, setCustomTimezone] = useState("");
  const [timezonesLoading, setTimezonesLoading] = useState(false);
  const [timezonesError, setTimezonesError] = useState(null);
  const [showPreview, setShowPreview] = useState(false);
  const [reportSuccess, setReportSuccess] = useState(false);
  const [showKundaliModal, setShowKundaliModal] = useState(false);
  const [isEditingKundali, setIsEditingKundali] = useState(false);
  const [showWelcomePoster, setShowWelcomePoster] = useState(true);
  const [onlyNameAndDate, setOnlyNameAndDate] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearchResults, setShowSearchResults] = useState(false);

  // MongoDB state
  const [savedProfiles, setSavedProfiles] = useState([]);
  const [showProfilesModal, setShowProfilesModal] = useState(false);
  const [dbStatus, setDbStatus] = useState("");
  const [astrologerName] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const fromUrl = params.get("astrologer");
      if (fromUrl && fromUrl.trim()) {
        sessionStorage.setItem("activeAstrologerName", fromUrl.trim());
        return fromUrl.trim();
      }
      return sessionStorage.getItem("activeAstrologerName") || "";
    } catch {
      return "";
    }
  });

  useEffect(() => {
    let active = true;
    async function loadTimezones() {
      try {
        setTimezonesLoading(true);
        const tzList = await fetchTimezones();
        if (!active) return;
        setTimezones(tzList);
      } catch (err) {
        if (!active) return;
        setTimezonesError(err?.message || "Failed to load timezones");
      } finally {
        if (active) {
          setTimezonesLoading(false);
        }
      }
    }
    loadTimezones();
    loadProfiles(); // also try to load profiles initially
    return () => {
      active = false;
    };
  }, []);

  const handleProtectedAction = (actionFn) => (e) => {
    if (!reportData) {
      if (e && e.preventDefault) e.preventDefault();
      setError("Generate Kundali First");
      return;
    }
    actionFn(e);
  };

  const loadProfiles = async () => {
    try {
      const p = await fetchSavedProfiles(astrologerName);
      setSavedProfiles(p || []);
    } catch (e) {
      console.error("Failed to load profiles", e);
    }
  };

  const loadSpecificProfile = async (id) => {
    try {
      setDbStatus("Loading from database...");
      setShowProfilesModal(false);
      const fullProfile = await fetchProfileById(id);

      // Populate form
      setName(fullProfile.name || "");
      setDate(fullProfile.date || "");
      setTime(fullProfile.time || "");
      setGender(fullProfile.gender || "Male");
      if (fullProfile.lat && fullProfile.lon) {
        setLatLon({
          lat: fullProfile.lat,
          lon: fullProfile.lon,
          display_name: fullProfile.location_name || "",
        });
      }
      setTzOffset(fullProfile.tz_offset || 5.5);

      // Auto-load report data if intact
      if (fullProfile.reportData) {
        setReportData(fullProfile.reportData);
      }
      setDbStatus("Loaded profile from database successfully!");
      setTimeout(() => setDbStatus(""), 3000);
    } catch (e) {
      setDbStatus("Error loading profile.");
      console.error(e);
      setTimeout(() => setDbStatus(""), 3000);
    }
  };

  const onPlaceSelected = (place) => {
    setLatLon(place);
    setCustomTimezone(place?.timezone || "");
    if (typeof place?.tz_offset_hours === "number" && !Number.isNaN(place.tz_offset_hours)) {
      setTzOffset(place.tz_offset_hours);
    }
  };

  const handleTimezoneSelect = (e) => {
    const value = e.target.value;
    setCustomTimezone(value);
    if (!value) return;
    const tz = timezones.find((t) => t.name === value);
    if (tz && typeof tz.tz_offset_hours === "number" && !Number.isNaN(tz.tz_offset_hours)) {
      setTzOffset(tz.tz_offset_hours);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setReportData(null);
    setReportFileUrl(null);

    if (!date) {
      setError("Please enter a valid Date of Birth.");
      return;
    }
    if (!onlyNameAndDate) {
      if (!time) {
        setError("Please enter a valid Time of Birth.");
        return;
      }
      if (!latLon) {
        setError("Please search for a Birth Place and select a location from the dropdown suggestions.");
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const finalTime = onlyNameAndDate ? "12:00" : time;
      const finalLatLon = onlyNameAndDate
        ? { lat: 28.6139, lon: 77.2090, display_name: "New Delhi, Delhi, India" }
        : latLon;
      const finalTzOffset = onlyNameAndDate ? 5.5 : tzOffset;

      const payload = {
        name,
        date,
        time: finalTime,
        tz_offset: finalTzOffset,
        lat: finalLatLon.lat,
        lon: finalLatLon.lon,
        style,
        language: languageMode,
        gender,
        location_name: finalLatLon.display_name,
        is_approximate: onlyNameAndDate
      };

      const detailedData = await fetchReportData(payload);

      // These are now handled within assemble_report_data on the backend
      // So we don't need to fetch them separately and risk overwriting with empty defaults
      console.log("Detailed report data received:", {
        hasPanchang: !!detailedData.panchang,
        hasShodashottari: !!(detailedData.shodashottari && detailedData.shodashottari.length),
        hasChaturshitisama: !!(detailedData.chaturshitisama && detailedData.chaturshitisama.length),
        hasNumerology: !!detailedData.favourable?.numerology
      });

      setReportData(detailedData);

      // Show Kundali immediately (do NOT block UI on MongoDB archiving or full PDF compilation)
      setReportSuccess(true);
      setShowKundaliModal(true);
      setIsEditingKundali(false);
      setIsSubmitting(false);
      setTimeout(() => setReportSuccess(false), 4000);

      // Save to MongoDB in background (non-blocking)
      setDbStatus("Archiving to MongoDB...");
      saveProfileToDB({
        ...payload,
        ...(astrologerName ? { astrologer_name: astrologerName } : {}),
        reportData: detailedData
      })
        .then(() => loadProfiles())
        .then(() => {
          setDbStatus("Saved securely to database!");
          setTimeout(() => setDbStatus(""), 3000);
        })
        .catch((dbErr) => {
          setDbStatus("Generated, but could not save to DB.");
          setTimeout(() => setDbStatus(""), 3000);
          console.warn("DB save warn:", dbErr);
        });

      // Compile full PDF in background (non-blocking) so Download PDF becomes ready silently
      createReport(payload)
        .then((fileUrl) => {
          setReportFileUrl(fileUrl);
        })
        .catch((pdfErr) => {
          console.warn("Background PDF generation warning:", pdfErr);
        });


    } catch (err) {
      console.error("Report generation error:", err);
      setError(err?.message || "Failed to generate report. Check backend logs.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenWorksheet = () => {
    if (!reportData) {
      setError("Please generate a report first.");
      return;
    }
    try {
      localStorage.setItem('worksheetData', JSON.stringify(reportData));
      const win = window.open('/?worksheet=true', 'InteractiveWorksheet', 'width=1400,height=900,menubar=no,toolbar=no,location=no,status=no');
      if (win) {
        win.focus();
        if (win.location.search.includes('worksheet=true')) {
          win.location.reload();
        }
      }
    } catch (e) {
      console.error("LocalStorage save failed:", e);
      setError("Failed to save worksheet data. The data may be too large for your browser's local storage.");
    }
  };

  const handleOpenBlankSheet = () => {
    if (!reportData) {
      setError("Please generate a report first.");
      return;
    }
    try {
      localStorage.setItem('worksheetData', JSON.stringify(reportData));
      const win = window.open('/?blank_sheet=true', 'BlankSheetViewer', 'width=1400,height=900,menubar=no,toolbar=no,location=no,status=no');
      if (win) {
        win.focus();
        if (win.location.search.includes('blank_sheet=true')) {
          win.location.reload();
        }
      }
    } catch (e) {
      console.error("LocalStorage save failed:", e);
      setError("Failed to save worksheet data. The data may be too large for your browser's local storage.");
    }
  };

  const handleOpenMatchmaking = () => {
    window.open('/?matchmaking=true', 'DivineCompatibility', 'width=1400,height=900,menubar=no,toolbar=no,location=no,status=no');
  };

  const handleOpenBiodata = () => {
    window.open('/?biodata=true', 'BiodataGenerator', 'width=1200,height=900,menubar=no,toolbar=no,location=no,status=no');
  };

  const handleKnowIshtaDev = () => {
    if (!reportData) {
      setError("Please generate a report first.");
      return;
    }
    try {
      const combinedData = {
        ishta_devata: reportData.ishta_devata,
        numerology: reportData.numerology || (reportData.favourable ? reportData.favourable.numerology : null)
      };
      localStorage.setItem('ishtaDevData', JSON.stringify(combinedData));
      const win = window.open('/?ishtaDev=true', 'IshtaDevViewer', 'width=800,height=900,menubar=no,toolbar=no,location=no,status=no');
      if (win) {
        win.focus();
        if (win.location.search.includes('ishtaDev=true')) {
          win.location.reload();
        }
      }
    } catch (e) {
      console.error("LocalStorage save failed for Ishta Dev:", e);
      setError("Failed to open the Ishta Dev window.");
    }
  };

  const handleOpenHTMLReport = () => {
    if (!reportData) {
      setError("Please generate a report first.");
      return;
    }
    try {
      localStorage.setItem('htmlReportData', JSON.stringify(reportData));
      const win = window.open('/?html_report=true', 'HTMLReportViewer', 'width=1400,height=900,menubar=no,toolbar=no,location=no,status=no');
      if (win) {
        win.focus();
        if (win.location.search.includes('html_report=true')) {
          win.location.reload();
        }
      }
    } catch (e) {
      console.error("LocalStorage save failed:", e);
      setError("Failed to save report data. The data may be too large for your browser's local storage.");
    }
  };

  const handleOpenHoroscope = () => {
    if (!reportData) {
      setError("Please generate a report first.");
      return;
    }
    try {
      localStorage.setItem('horoscopeData', JSON.stringify(reportData));
      const win = window.open('/?horoscope=true', 'HoroscopePrediction', 'width=1200,height=900,menubar=no,toolbar=no,location=no,status=no');
      if (win) {
        win.focus();
        if (win.location.search.includes('horoscope=true')) {
          win.location.reload();
        }
      }
    } catch (e) {
      console.error("LocalStorage save failed for Horoscope:", e);
      setError("Failed to open the Horoscope window.");
    }
  };

  const handleOpenDeepHoroscope = (type) => {
    if (!reportData) {
      setError("Please generate a report first.");
      return;
    }
    try {
      localStorage.setItem('deepHoroscopeData', JSON.stringify(reportData));
      const win = window.open(`/?deep_horoscope=${type}`, 'DeepHoroscopeViewer', 'width=1200,height=900,menubar=no,toolbar=no,location=no,status=no');
      if (win) {
        win.focus();
        if (win.location.search.includes(`deep_horoscope=${type}`)) {
          win.location.reload();
        }
      }
    } catch (e) {
      console.error("LocalStorage save failed for Deep Horoscope:", e);
      setError("Failed to open the Deep Horoscope window.");
    }
  };

  const handleOpenAdvancedMuhurt = () => {
    const win = window.open('/?advanced_muhurt=true', 'AdvancedMuhurtaSearch', 'width=1200,height=900,menubar=no,toolbar=no,location=no,status=no');
    if (win) win.focus();
  };

  const handleOpenTarotReading = () => {
    const params = new URLSearchParams({
      tarot: 'true'
    });
    const win = window.open(`/?${params.toString()}`, 'TarotReading', 'width=1400,height=900,menubar=no,toolbar=no,location=no,status=no');
    if (win) win.focus();
  };

  const handleOpenPrashna = () => {
    const win = window.open('/?prashna=true', 'PrashnaEngine', 'width=1000,height=800,menubar=no,toolbar=no,location=no,status=no');
    if (win) win.focus();
  };

  const handleOpenAshtamangala = () => {
    const win = window.open('/?ashtamangala=true', 'AshtamangalaPrasna', 'width=1000,height=800,menubar=no,toolbar=no,location=no,status=no');
    if (win) win.focus();
  };

  const handleOpenBTR = () => {
    const win = window.open('/?btr=true', 'BTRWizard', 'width=1000,height=800,menubar=no,toolbar=no,location=no,status=no');
    if (win) win.focus();
  };

  const handleOpenKPAstrology = () => {
    if (reportData) {
      try { localStorage.setItem('worksheetData', JSON.stringify(reportData)); } catch (e) { }
    }
    const params = new URLSearchParams({
      kp_astrology: 'true',
      name: name || '',
      date: date || '',
      time: time || '',
      lat: latLon?.lat || '',
      lon: latLon?.lon || '',
      tz: tzOffset || '0',
      gender: gender || 'Male'
    });
    const win = window.open(`/?${params.toString()}`, 'KPEngine', 'width=1100,height=850,menubar=no,toolbar=no,location=no,status=no');
    if (win) win.focus();
  };

  const handleOpenNadi = () => {
    // Determine active date from form or loaded reportData
    const activeDate = date || reportData?.basic_details?.birth_date || reportData?.basic_details?.Date || '';
    if (!activeDate) {
      alert("Please enter at least your Date of Birth in the Generate Kundali form.");
      return;
    }

    const isDobOnly = Boolean(!time || !latLon || onlyNameAndDate);
    const finalTime = isDobOnly ? "12:00" : time;
    const finalLat = (latLon && latLon.lat) ? latLon.lat : 28.6139;
    const finalLon = (latLon && latLon.lon) ? latLon.lon : 77.2090;
    const finalTz = tzOffset !== undefined && tzOffset !== null ? tzOffset : 5.5;
    const locName = latLon?.display_name || (isDobOnly ? "Standard (12:00 Noon Ephemeris)" : "Birth Location");

    try {
      localStorage.setItem('kundaliFormData', JSON.stringify({
        name: name || '',
        date: activeDate,
        time: isDobOnly ? '' : time,
        lat: isDobOnly ? '' : (latLon?.lat || ''),
        lon: isDobOnly ? '' : (latLon?.lon || ''),
        tz: finalTz,
        gender: gender || 'Male',
        location_name: locName,
        is_dob_only: isDobOnly
      }));
      if (reportData) {
        localStorage.setItem('worksheetData', JSON.stringify(reportData));
      }
    } catch (e) { }

    const params = new URLSearchParams({
      nadi: 'true',
      name: name || '',
      date: activeDate,
      time: isDobOnly ? '' : time,
      lat: isDobOnly ? '' : (latLon?.lat || ''),
      lon: isDobOnly ? '' : (latLon?.lon || ''),
      tz: String(finalTz),
      gender: gender || 'Male',
      dob_only: isDobOnly ? 'true' : 'false',
      loc: locName
    });
    const win = window.open(`/?${params.toString()}`, 'NadiViewer', 'width=1250,height=920,menubar=no,toolbar=no,location=no,status=no');
    if (win) win.focus();
  };

  const handleOpenGarga = () => {
    const win = window.open('/?garga=true', 'GargaSutrasViewer', 'width=1000,height=800,menubar=no,toolbar=no,location=no,status=no');
    if (win) win.focus();
  };

  const handleOpenMantra = () => {
    const win = window.open('/?mantra=true', 'MantraTracker', 'width=1000,height=800,menubar=no,toolbar=no,location=no,status=no');
    if (win) win.focus();
  };

  const handleOpenBrahmaMuhurt = () => {
    const win = window.open('/?brahma_muhurt=true', 'BrahmaMuhurtViewer', 'width=1000,height=800,menubar=no,toolbar=no,location=no,status=no');
    if (win) win.focus();
  };

  const handleOpenSynastry = () => {
    const win = window.open('/?synastry=true', 'SynastryDashboard', 'width=1200,height=900,menubar=no,toolbar=no,location=no,status=no');
    if (win) win.focus();
  };

  const handleOpenStudy = () => {
    const params = new URLSearchParams({
      study: 'true',
      name: name || '',
      date: date || '',
      time: time || '',
      lat: latLon?.lat || '',
      lon: latLon?.lon || '',
      tz: tzOffset || '0'
    });
    const win = window.open(`/?${params.toString()}`, 'StudyViewer', 'width=1200,height=900,menubar=no,toolbar=no,location=no,status=no');
    if (win) win.focus();
  };

  const handleOpenFinance = () => {
    if (reportData) {
      try { localStorage.setItem('worksheetData', JSON.stringify(reportData)); } catch (e) { }
    }
    const params = new URLSearchParams({
      finance: 'true',
      name: name || '',
      date: date || '',
      time: time || '',
      lat: latLon?.lat || '',
      lon: latLon?.lon || '',
      tz: tzOffset || '0'
    });
    const win = window.open(`/?${params.toString()}`, 'FinanceViewer', 'width=1200,height=900,menubar=no,toolbar=no,location=no,status=no');
    if (win) win.focus();
  };

  const handleOpenMarriage = () => {
    if (reportData) {
      try { localStorage.setItem('worksheetData', JSON.stringify(reportData)); } catch (e) { }
    }
    const params = new URLSearchParams({
      marriage: 'true',
      name: name || '',
      date: date || '',
      time: time || '',
      lat: latLon?.lat || '',
      lon: latLon?.lon || '',
      tz: tzOffset || '0'
    });
    const win = window.open(`/?${params.toString()}`, 'MarriageViewer', 'width=1200,height=900,menubar=no,toolbar=no,location=no,status=no');
    if (win) win.focus();
  };

  const handleOpenBusiness = () => {
    if (reportData) {
      try { localStorage.setItem('worksheetData', JSON.stringify(reportData)); } catch (e) { }
    }
    const params = new URLSearchParams({
      business: 'true',
      name: name || '',
      date: date || '',
      time: time || '',
      lat: latLon?.lat || '',
      lon: latLon?.lon || '',
      tz: tzOffset || '0'
    });
    const win = window.open(`/?${params.toString()}`, 'BusinessViewer', 'width=1200,height=900,menubar=no,toolbar=no,location=no,status=no');
    if (win) win.focus();
  };

  const handleOpenHealth = () => {
    if (reportData) {
      try { localStorage.setItem('worksheetData', JSON.stringify(reportData)); } catch (e) { }
    }
    const params = new URLSearchParams({
      health: 'true',
      name: name || '',
      date: date || '',
      time: time || '',
      lat: latLon?.lat || '',
      lon: latLon?.lon || '',
      tz: tzOffset || '0'
    });
    const win = window.open(`/?${params.toString()}`, 'HealthViewer', 'width=1200,height=900,menubar=no,toolbar=no,location=no,status=no');
    if (win) win.focus();
  };

  const handleOpenParentsHealth = () => {
    if (reportData) {
      try { localStorage.setItem('worksheetData', JSON.stringify(reportData)); } catch (e) { }
    }
    const params = new URLSearchParams({
      parents_health: 'true',
      name: name || '',
      date: date || '',
      time: time || '',
      lat: latLon?.lat || '',
      lon: latLon?.lon || '',
      tz: tzOffset || '0'
    });
    const win = window.open(`/?${params.toString()}`, 'ParentsHealthViewer', 'width=1200,height=900,menubar=no,toolbar=no,location=no,status=no');
    if (win) win.focus();
  };

  const handleOpenSpouseHealth = () => {
    if (reportData) {
      try { localStorage.setItem('worksheetData', JSON.stringify(reportData)); } catch (e) { }
    }
    const params = new URLSearchParams({
      spouse_health: 'true',
      name: name || '',
      date: date || '',
      time: time || '',
      lat: latLon?.lat || '',
      lon: latLon?.lon || '',
      tz: tzOffset || '0'
    });
    const win = window.open(`/?${params.toString()}`, 'SpouseHealthViewer', 'width=1200,height=900,menubar=no,toolbar=no,location=no,status=no');
    if (win) win.focus();
  };

  const handleOpenChildrenHealth = () => {
    if (reportData) {
      try { localStorage.setItem('worksheetData', JSON.stringify(reportData)); } catch (e) { }
    }
    const params = new URLSearchParams({
      children_health: 'true',
      name: name || '',
      date: date || '',
      time: time || '',
      lat: latLon?.lat || '',
      lon: latLon?.lon || '',
      tz: tzOffset || '0'
    });
    const win = window.open(`/?${params.toString()}`, 'ChildrenHealthViewer', 'width=1200,height=900,menubar=no,toolbar=no,location=no,status=no');
    if (win) win.focus();
  };

  const handleOpenMentalPeace = () => {
    if (reportData) {
      try { localStorage.setItem('worksheetData', JSON.stringify(reportData)); } catch (e) { }
    }
    const params = new URLSearchParams({
      mental_peace: 'true',
      name: name || '',
      date: date || '',
      time: time || '',
      lat: latLon?.lat || '',
      lon: latLon?.lon || '',
      tz: tzOffset || '0'
    });
    const win = window.open(`/?${params.toString()}`, 'MentalPeaceViewer', 'width=1200,height=900,menubar=no,toolbar=no,location=no,status=no');
    if (win) win.focus();
  };

  const handleOpenHomePeace = () => {
    if (reportData) {
      try { localStorage.setItem('worksheetData', JSON.stringify(reportData)); } catch (e) { }
    }
    const params = new URLSearchParams({
      home_peace: 'true',
      name: name || '',
      date: date || '',
      time: time || '',
      lat: latLon?.lat || '',
      lon: latLon?.lon || '',
      tz: tzOffset || '0'
    });
    const win = window.open(`/?${params.toString()}`, 'HomePeaceViewer', 'width=1200,height=900,menubar=no,toolbar=no,location=no,status=no');
    if (win) win.focus();
  };

  const handleOpenVastu = () => {
    const params = new URLSearchParams({
      vastu: 'true',
      name: name || '',
      date: date || '',
      time: time || '',
      lat: latLon?.lat || '',
      lon: latLon?.lon || '',
      tz: tzOffset || '5.5',
      loc: latLon?.display_name || ''
    });
    const win = window.open(`/?${params.toString()}`, 'VastuAnalyzer', 'width=1400,height=900,menubar=no,toolbar=no,location=no,status=no');
    if (win) win.focus();
  };

  const handleOpenNumerology = () => {
    const params = new URLSearchParams({
      numerology: 'true',
      name: name || '',
      date: date || '',
      time: time || '',
      lat: latLon?.lat || '',
      lon: latLon?.lon || '',
      tz: tzOffset || '5.5',
      loc: latLon?.display_name || ''
    });
    const win = window.open(`/?${params.toString()}`, 'NumerologyDashboard', 'width=1400,height=900,menubar=no,toolbar=no,location=no,status=no');
    if (win) win.focus();
  };

  const handleOpenFaceReading = () => {
    const params = new URLSearchParams({
      face_reading: 'true',
      name: name || ''
    });
    const win = window.open(`/?${params.toString()}`, 'FaceReading', 'width=1400,height=900,menubar=no,toolbar=no,location=no,status=no');
    if (win) win.focus();
  };

  const handleOpenPalmistry = () => {
    const params = new URLSearchParams({
      palmistry: 'true',
      name: name || ''
    });
    const win = window.open(`/?${params.toString()}`, 'Palmistry', 'width=1400,height=900,menubar=no,toolbar=no,location=no,status=no');
    if (win) win.focus();
  };


  const handleOpenPredictionNumerology = () => {
    const params = new URLSearchParams({
      prediction_numerology: 'true',
      name: name || '',
      date: date || '',
      time: time || '',
      lat: latLon?.lat || '',
      lon: latLon?.lon || '',
      tz: tzOffset || '5.5',
      loc: latLon?.display_name || ''
    });
    const win = window.open(`/?${params.toString()}`, 'PredictionNumerology', 'width=1400,height=900,menubar=no,toolbar=no,location=no,status=no');
    if (win) win.focus();
  };

  const handleOpenDailyNumerology = () => {
    const params = new URLSearchParams({
      daily_numerology: 'true',
      name: name || '',
      date: date || '',
      time: time || '',
      lat: latLon?.lat || '',
      lon: latLon?.lon || '',
      tz: tzOffset || '5.5',
      loc: latLon?.display_name || ''
    });
    const win = window.open(`/?${params.toString()}`, 'DailyNumerology', 'width=1400,height=900,menubar=no,toolbar=no,location=no,status=no');
    if (win) win.focus();
  };

  const handleOpenRemedyNumerology = () => {
    const params = new URLSearchParams({
      remedy_numerology: 'true',
      name: name || '',
      date: date || '',
      time: time || '',
      lat: latLon?.lat || '',
      lon: latLon?.lon || '',
      tz: tzOffset || '5.5',
      loc: latLon?.display_name || ''
    });
    const win = window.open(`/?${params.toString()}`, 'RemedyNumerology', 'width=1400,height=900,menubar=no,toolbar=no,location=no,status=no');
    if (win) win.focus();
  };

  const handleOpenMedicalNumerology = () => {
    const params = new URLSearchParams({
      medical_numerology: 'true',
      name: name || '',
      date: date || '',
      time: time || '',
      lat: latLon?.lat || '',
      lon: latLon?.lon || '',
      tz: tzOffset || '5.5',
      loc: latLon?.display_name || ''
    });
    const win = window.open(`/?${params.toString()}`, 'MedicalNumerology', 'width=1400,height=900,menubar=no,toolbar=no,location=no,status=no');
    if (win) win.focus();
  };

  const handleOpenPersonalityNumerology = () => {
    const params = new URLSearchParams({
      personality_numerology: 'true',
      name: name || '',
      date: date || '',
      time: time || '',
      lat: latLon?.lat || '',
      lon: latLon?.lon || '',
      tz: tzOffset || '5.5',
      loc: latLon?.display_name || ''
    });
    const win = window.open(`/?${params.toString()}`, 'PersonalityNumerology', 'width=1400,height=900,menubar=no,toolbar=no,location=no,status=no');
    if (win) win.focus();
  };

  const handleOpenMarriageNumerology = () => {
    const params = new URLSearchParams({
      marriage_numerology: 'true',
      name: name || '',
      date: date || '',
      time: time || '',
      lat: latLon?.lat || '',
      lon: latLon?.lon || '',
      tz: tzOffset || '5.5',
      loc: latLon?.display_name || ''
    });
    const win = window.open(`/?${params.toString()}`, 'MarriageNumerology', 'width=1400,height=900,menubar=no,toolbar=no,location=no,status=no');
    if (win) win.focus();
  };

  const handleOpenCarrierNumerology = () => {
    const params = new URLSearchParams({
      carrier_numerology: 'true',
      name: name || '',
      date: date || '',
      time: time || '',
      lat: latLon?.lat || '',
      lon: latLon?.lon || '',
      tz: tzOffset || '5.5',
      loc: latLon?.display_name || ''
    });
    const win = window.open(`/?${params.toString()}`, 'CarrierNumerology', 'width=1400,height=900,menubar=no,toolbar=no,location=no,status=no');
    if (win) win.focus();
  };

  const handleOpenRemedies = () => {
    if (reportData) {
      try { localStorage.setItem('worksheetData', JSON.stringify(reportData)); } catch (e) { }
    }
    const params = new URLSearchParams({
      remedy: 'true',
      name: name || '',
      date: date || '',
      time: time || '',
      lat: latLon?.lat || '',
      lon: latLon?.lon || '',
      tz: tzOffset || '5.5',
      loc: latLon?.display_name || ''
    });
    const win = window.open(`/?${params.toString()}`, 'RemedyViewer', 'width=1400,height=900,menubar=no,toolbar=no,location=no,status=no');
  };

  // Sync reportData with localStorage so global search can access it
  useEffect(() => {
    if (reportData) {
      localStorage.setItem('worksheetData', JSON.stringify(reportData));
    }
  }, [reportData]);

  const searchOptions = getSearchOptions(setError);

  const filteredSearchOptions = searchQuery.trim()
    ? searchOptions.filter(opt => {
      const query = searchQuery.toLowerCase();
      return opt.label.toLowerCase().includes(query) || opt.keywords.some(k => k.toLowerCase().includes(query));
    })
    : [];

  const handleSearchSubmit = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredSearchOptions.length > 0) {
        filteredSearchOptions[0].action();
        setSearchQuery("");
        setShowSearchResults(false);
      }
    }
  };

  return (
    <div className="h-screen bg-gray-50 p-6 relative overflow-hidden">
      <FallingFlowers />
      {/* Decorative Side Images */}
      <img
        src="/deities/match1.jpg"
        alt="Banana Tree Left"
        className="hidden md:block absolute -left-12 lg:left-4 xl:left-8 2xl:left-16 top-1/4 w-40 lg:w-48 xl:w-56 2xl:w-72 h-auto object-contain rounded-3xl shadow-[0_0_40px_rgba(251,146,60,0.3)] mix-blend-multiply z-0 opacity-40 xl:opacity-100 transition-all duration-500"
      />
      <img
        src="/deities/jupiter.jpg"
        alt="Banana Tree Right"
        className="hidden md:block absolute -right-12 lg:right-4 xl:right-8 2xl:right-16 top-1/4 w-40 lg:w-48 xl:w-56 2xl:w-72 h-auto object-contain rounded-3xl shadow-[0_0_40px_rgba(251,146,60,0.3)] mix-blend-multiply z-0 opacity-40 xl:opacity-100 transition-all duration-500"
      />

      {/* Welcome Poster Modal */}
      {showWelcomePoster && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-in fade-in duration-300">
          <div className="relative max-w-lg w-full bg-transparent animate-in zoom-in-95 duration-300 mt-16">

            {/* Overlapping Circular Video Badge (Ganesh Ji position) */}
            <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-32 h-32 rounded-full border-4 border-amber-500 bg-white overflow-hidden shadow-2xl z-20 flex items-center justify-center">
              <video
                src="/deities/navgrah.mp4"
                autoPlay
                loop
                muted
                playsInline
                className="w-full h-full object-cover"
              />
            </div>

            {/* Main Poster Content */}
            <div className="relative rounded-3xl overflow-hidden border-4 border-amber-500 shadow-2xl bg-white flex flex-col">
              <button
                onClick={() => setShowWelcomePoster(false)}
                className="absolute top-4 right-4 z-50 bg-black/60 hover:bg-black/80 text-white w-10 h-10 rounded-full flex items-center justify-center text-xl font-bold transition-all shadow-lg hover:scale-110 active:scale-95 cursor-pointer"
                title="Close"
              >
                ✖
              </button>
              <img
                src="/deities/shekar4.png"
                alt="Welcome Poster"
                className="w-full h-auto object-contain"
              />
              <div className="w-full bg-amber-500 py-1 text-center text-black text-[20px] font-black uppercase tracking-widest border-t border-amber-600 shadow-inner">
                " शेखर "
              </div>
              <div className="w-full bg-amber-500 py-1 text-center text-black text-[20px] font-black uppercase tracking-widest border-t border-amber-600 shadow-inner">
                "ज्योतिषाचार्य"
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Loading Modal with Video */}
      {isSubmitting && (
        <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-slate-950/90 backdrop-blur-md transition-all duration-300">
          <video
            src="/deities/navgrah.mp4"
            autoPlay
            loop
            muted
            playsInline
            className="w-72 h-72 object-cover rounded-full shadow-[0_0_80px_rgba(251,146,60,0.4)] border-[6px] border-orange-500/30"
          />
          <h2 className="mt-8 text-3xl font-black font-serif italic text-transparent bg-clip-text bg-gradient-to-r from-orange-300 to-amber-500 tracking-widest animate-pulse">
            {t('generating_kundali', 'CONSULTING THE STARS...')}
          </h2>
          <p className="mt-3 text-orange-200/60 text-lg font-medium tracking-wide uppercase text-center max-w-md">
            Please wait while we mathematically generate your Vedic Astrology profile
          </p>
        </div>
      )}
      {/* Success Toast */}
      {reportSuccess && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[9999] animate-bounce">
          <div className="bg-green-600 text-white px-8 py-4 rounded-2xl shadow-2xl flex items-center gap-3 text-lg font-bold border-2 border-green-400">
            <span className="text-2xl">✅</span> Reports Generated
          </div>
        </div>
      )}
      <div className="relative z-10 w-full max-w-[98%] mx-auto flex flex-col lg:flex-row gap-4 h-[calc(100vh-2rem)] overflow-hidden">

        {/* Left Panel */}
        <div className="hidden lg:flex lg:w-1/4 flex-col gap-3 overflow-hidden pb-8 pr-2">
          <div className="bg-white/90 backdrop-blur rounded-xl shadow p-4 border border-indigo-50">
            <h3 className="font-bold text-indigo-900 mb-3 border-b pb-2">Core Reports & Compatibility</h3>
            <div className="flex flex-col gap-2">
              <button onClick={handleProtectedAction(handleOpenWorksheet)} className="w-full text-left px-4 py-2 rounded-lg text-sm font-bold transition-all bg-purple-100 text-black shadow hover:bg-purple-700 hover:text-white flex items-center gap-2"><span>✨</span> {t('open_worksheet')}</button>
              <button onClick={handleProtectedAction(handleOpenBlankSheet)} className="w-full text-left px-4 py-2 rounded-lg text-sm font-bold transition-all bg-slate-200 text-black shadow hover:bg-slate-300 flex items-center gap-2"><span>📝</span> {t('blank_sheet', 'Blank Sheet')}</button>
              <button onClick={handleProtectedAction(handleOpenHTMLReport)} className="w-full text-left px-4 py-2 rounded-lg text-sm font-bold transition-all bg-rose-50 text-rose-950 border border-rose-200 shadow hover:bg-rose-600 hover:text-white flex items-center gap-2"><span>🌐</span> {t('detailed_report')}</button>
              <button onClick={handleProtectedAction(handleOpenRemedies)} className="w-full text-left px-4 py-2 rounded-lg text-sm font-bold transition-all bg-amber-100 text-black shadow hover:bg-amber-600 flex items-center gap-2"><span>📿</span> Remedy</button>
              <div className="flex flex-col gap-1 bg-amber-50 p-2 rounded-lg border border-amber-200">
                <div className="text-xs font-bold text-amber-900 mb-1">Detailed Horoscopes:</div>
                <div className="flex gap-1">
                  <button onClick={handleProtectedAction(() => handleOpenDeepHoroscope('daily'))} className="flex-1 text-center py-1 rounded bg-amber-100 text-xs font-bold hover:bg-amber-500"><span>🌟</span> Daily</button>
                  <button onClick={handleProtectedAction(() => handleOpenDeepHoroscope('monthly'))} className="flex-1 text-center py-1 rounded bg-amber-100 text-xs font-bold hover:bg-amber-500"><span>🌙</span> Monthly</button>
                  <button onClick={handleProtectedAction(() => handleOpenDeepHoroscope('yearly'))} className="flex-1 text-center py-1 rounded bg-amber-100 text-xs font-bold hover:bg-amber-500"><span>☀️</span> Yearly</button>
                </div>
              </div>
              <button onClick={handleProtectedAction(handleKnowIshtaDev)} className="w-full text-left px-4 py-2 rounded-lg text-sm font-bold transition-all bg-indigo-100 text-black shadow hover:bg-indigo-700 hover:text-white flex items-center gap-2"><span>🖥️</span> {t('ishta_dev')}</button>
              <button onClick={handleProtectedAction(handleOpenMatchmaking)} className="w-full text-left px-4 py-2 rounded-lg text-sm font-bold transition-all bg-pink-100 text-black shadow hover:bg-pink-700 hover:text-white flex items-center gap-2"><span>💏</span> {t('match_making')}</button>
              <button onClick={handleProtectedAction(() => window.open('/?compatibility-hub=true&calculator=weekly-relationship', 'WeeklyRelationshipHoroscope', 'width=1400,height=900,menubar=no,toolbar=no,location=no,status=no'))} className="w-full text-left px-4 py-2 rounded-lg text-sm font-bold transition-all bg-rose-100 text-black shadow hover:bg-rose-700 hover:text-white flex items-center gap-2"><span>💑</span> Weekly Relationship</button>
              <button onClick={handleProtectedAction(() => window.open('/?compatibility-hub=true', 'LoveCalculator', 'width=1400,height=900,menubar=no,toolbar=no,location=no,status=no'))} className="w-full text-left px-4 py-2 rounded-lg text-sm font-bold transition-all bg-rose-100 text-black shadow hover:bg-rose-700 hover:text-white flex items-center gap-2"><span>💖</span> Love Calculator</button>
              <button onClick={handleProtectedAction(handleOpenBiodata)} className="w-full text-left px-4 py-2 rounded-lg text-sm font-bold transition-all bg-emerald-100 text-black shadow hover:bg-emerald-600 hover:text-white flex items-center gap-2"><span>📋</span> Bio Data</button>
              <button onClick={handleProtectedAction(handleOpenAdvancedMuhurt)} className="w-full text-left px-4 py-2 rounded-lg text-sm font-bold transition-all bg-teal-100 text-black shadow hover:bg-teal-700 hover:text-white flex items-center gap-2"><span>✨</span> {t('muhurt_calculator')}</button>
            </div>
          </div>
        </div>

        {/* Center Panel (Form) */}
        <div className="w-full lg:w-2/4 bg-white rounded-lg shadow-xl p-6 border border-gray-100 flex flex-col h-full overflow-hidden relative z-10">

          <div className="flex items-center justify-between mb-3">
            <div>
              {astrologerName && (
                <div className="inline-flex items-center gap-1.5 mb-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-indigo-900 to-purple-900 text-amber-300 text-xs font-extrabold shadow-sm border border-amber-400/40">
                  <span>🙏</span>
                  <span>Astrologer: {astrologerName}</span>
                </div>
              )}
              <h1 className="text-2xl font-serif italic font-black text-indigo-900 tracking-wide">{t('generate_kundali', 'Generate Kundali')}</h1>
              <p className="text-orange-700 font-bold text-xs mt-1 font-serif leading-relaxed">
                आदित्यादिग्रहाः सर्वे नक्षत्राणि च राशयः।<br />आयुः कुर्वन्तु ते नित्यं यस्यैषा जन्मपत्रिका॥
              </p>
            </div>
            <div className="flex items-center gap-4">
              {dbStatus && <div className="text-xs font-bold text-amber-600 bg-amber-50 px-3 py-1 rounded animate-pulse">{dbStatus}</div>}

              <button
                onClick={() => setShowProfilesModal(true)}
                className="bg-indigo-50 border border-indigo-200 text-indigo-700 px-4 py-2 rounded-xl text-sm font-bold shadow-sm hover:bg-indigo-100 flex items-center gap-2"
              >
                <span>🗄️</span> {t('database')} ({savedProfiles.length})
              </button>
            </div>
          </div>

          {/* Database Modal */}
          {showProfilesModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
              <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl p-6 border border-indigo-100 max-h-[80vh] overflow-auto relative">
                <button onClick={() => setShowProfilesModal(false)} className="absolute top-4 right-4 text-gray-400 hover:text-black">✖</button>
                <h2 className="text-2xl font-serif font-bold text-indigo-900 mb-2">{t('saved_profiles')}</h2>
                <p className="text-xs uppercase tracking-widest text-gray-500 font-bold mb-6">{t('mongodb_archive')}</p>

                {savedProfiles.length === 0 ? (
                  <div className="p-8 text-center text-gray-400 italic bg-gray-50 rounded-xl">{t('no_profiles_found')}</div>
                ) : (
                  <div className="space-y-3">
                    {savedProfiles.map(p => (
                      <button key={p.id} onClick={() => loadSpecificProfile(p.id)} className="w-full text-left p-4 rounded-xl border border-indigo-50 hover:bg-indigo-50 hover:border-indigo-200 transition-all group flex justify-between items-center bg-white shadow-sm">
                        <div>
                          <div className="font-bold text-gray-800 text-lg group-hover:text-indigo-800">{p.name || "Unknown"}</div>
                          <div className="text-xs text-gray-500 mt-1">{p.date} • {p.time} • {p.location_name?.split(',')[0]}</div>
                        </div>
                        <div className="text-2xl opacity-10 group-hover:opacity-100 transition-opacity">☁️</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <div className="flex items-center gap-2 mb-2 bg-indigo-50/50 p-2 rounded-xl border border-indigo-100/50">
              <input
                type="checkbox"
                id="approximateMode"
                checked={onlyNameAndDate}
                onChange={(e) => setOnlyNameAndDate(e.target.checked)}
                className="w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
              />
              <label htmlFor="approximateMode" className="text-sm font-semibold text-indigo-900 cursor-pointer">
                I don't know my exact birth time or location (Use default time & location)
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="col-span-1">
                <div className="text-[15px] font-medium text-orange-900">{t('full_name')}</div>
                <input
                  className="w-full border rounded p-1.5 text-sm"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('eg_name')}
                />
              </label>

              <label>
                <div className="text-[15px] font-medium text-orange-900">{t('gender')}</div>
                <select
                  className="w-full border rounded p-1.5 text-sm"
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                >
                  <option value="Male">{t('male')}</option>
                  <option value="Female">{t('female')}</option>
                  <option value="Other">{t('other')}</option>
                </select>
              </label>

              <label>
                <div className="text-[15px] font-medium text-orange-900">{t('date_of_birth')}</div>
                <input
                  type="date"
                  className="w-full border rounded p-1.5 text-sm"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </label>

              {!onlyNameAndDate && (
                <>
                  <label>
                    <div className="text-[15px] font-medium text-orange-900">{t('time_of_birth', 'Time of Birth')}</div>
                    <input
                      type="time"
                      className="w-full border rounded p-1.5 text-sm"
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                    />
                  </label>

                  <label>
                    <div className="text-[15px] font-medium text-orange-900">Timezone Offset (hrs)</div>
                    <input
                      type="number"
                      step="0.5"
                      className="w-full border rounded p-1.5 text-sm"
                      value={tzOffset}
                      onChange={(e) => setTzOffset(parseFloat(e.target.value))}
                    />
                  </label>

                  <label>
                    <div className="text-[15px] font-medium text-orange-900">Timezone (override)</div>
                    <select
                      className="w-full border rounded p-1.5 text-sm"
                      value={customTimezone}
                      onChange={(e) => setCustomTimezone(e.target.value)}
                    >
                      <option value="">Auto-detect from location</option>
                      {timezones && timezones.map((tz, idx) => (
                        <option key={idx} value={tz.name}>{tz.name}</option>
                      ))}
                    </select>
                  </label>
                </>
              )}
            </div>

            {!onlyNameAndDate && (
              <>
                <div>
                  <div className="text-[15px] font-medium text-orange-900">{t('birth_place')}</div>
                  <PlaceAutocomplete value={latLon?.display_name || ""} onSelect={onPlaceSelected} />
                  {latLon && (
                    <div className="mt-2 text-xs text-gray-500 space-y-1">
                      <div>
                        {t('selected')}: {latLon.display_name} ({latLon.lat.toFixed(4)}, {latLon.lon.toFixed(4)})
                      </div>
                      {(latLon.timezone || typeof latLon.tz_offset_hours === "number") && (
                        <div>
                          {t('timezone')}: {latLon.timezone || "Unknown"}{" "}
                          {typeof latLon.tz_offset_hours === "number"
                            ? `(UTC${latLon.tz_offset_hours >= 0 ? "+" : ""}${latLon.tz_offset_hours})`
                            : ""}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">



                </div>
              </>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">

            </div>

            {error && <div className="text-red-600">{error}</div>}

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={isSubmitting}
                className="bg-indigo-600 text-[18px] text-white px-4 py-1.5 rounded hover:bg-indigo-700 disabled:opacity-60"
              >
                {isSubmitting ? t('generating', 'Generating...') : t('generate_kundali', 'Generate Detailed Report')}
              </button>


            </div>
          </form>

          {/* Search Dashboard Features */}
          <div className="mt-4 mb-2 relative z-30">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <svg className="h-5 w-5 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
                </svg>
              </div>
              <input
                type="text"
                placeholder=" Search Here: Try typing 'Lagna', 'D1', 'Marriage', or 'Horoscope'..."
                className="w-full pl-12 pr-4 py-3 rounded-2xl border-2 border-indigo-600 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 text-base transition-all shadow-sm"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowSearchResults(true);
                }}
                onFocus={() => setShowSearchResults(true)}
                onKeyDown={handleSearchSubmit}
                onBlur={() => setTimeout(() => setShowSearchResults(false), 200)}
              />
              {searchQuery && (
                <button
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-gray-600"
                  onClick={() => setSearchQuery("")}
                >
                  ✖
                </button>
              )}
            </div>

            {showSearchResults && searchQuery.trim() && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-xl border border-gray-100 max-h-60 overflow-y-auto z-40">
                {filteredSearchOptions.length > 0 ? (
                  filteredSearchOptions.map((opt, i) => (
                    <div
                      key={i}
                      className="px-4 py-3 hover:bg-indigo-50 cursor-pointer flex items-center justify-between border-b border-gray-50 last:border-0"
                      onMouseDown={(e) => {
                        e.preventDefault(); // prevent blur
                        opt.action();
                        setSearchQuery("");
                        setShowSearchResults(false);
                      }}
                    >
                      <span className="font-semibold text-gray-900">{opt.label}</span>
                      <span className="text-[18px] text-indigo-600 font-medium">Open ↗</span>
                    </div>
                  ))
                ) : (
                  <div className="px-4 py-4 text-center text-gray-500">No matching reports found</div>
                )}
              </div>
            )}
          </div>


          <div className="lg:hidden mt-6 space-y-4">
            <h2 className="text-xl font-semibold text-black mb-2">{t('preview_results')} (Mobile)</h2>
            <div className="flex flex-wrap gap-2">
              <button onClick={handleProtectedAction(handleOpenWorksheet)} className="px-3 py-1 rounded bg-purple-100 text-xs font-bold shadow">✨ Worksheet</button>
              <button onClick={handleProtectedAction(handleOpenBlankSheet)} className="px-3 py-1 rounded bg-slate-200 text-xs font-bold shadow">📝 Blank Sheet</button>
              <button onClick={handleProtectedAction(handleOpenHTMLReport)} className="px-3 py-1 rounded bg-rose-50 text-xs font-bold shadow">🌐 Detailed Report</button>
              <button onClick={handleProtectedAction(handleOpenNumerology)} className="px-3 py-1 rounded bg-rose-50 text-xs font-bold shadow">🔮 Numerology</button>
              <button onClick={handleProtectedAction(handleOpenPrashna)} className="px-3 py-1 rounded bg-amber-100 text-xs font-bold shadow">🔮 Prashna</button>
              {/* ... other top mobile buttons ... */}
              <span className="text-xs text-gray-500 py-1">Please use desktop for full features</span>
            </div>
          </div>



          {showPreview && (
            <div className="space-y-4 animate-in fade-in duration-500 mt-6 border-t pt-4">
              <div>
                <h3 className="text-lg font-medium text-gray-700 mb-2">{t('pdf_preview')}</h3>
                <ReportPreview fileUrl={reportFileUrl} />
              </div>
            </div>
          )}

          {showKundaliModal && reportData && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl overflow-hidden relative animate-fade-in flex flex-col md:flex-row">
                <button
                  onClick={() => setShowKundaliModal(false)}
                  className="absolute top-4 right-4 text-black hover:text-red-800 bg-red-400 hover:bg-slate-200 rounded-full p-2 transition-all z-10"
                >
                  <X className="w-5 h-5" />
                </button>

                {/* Left Side: Details */}
                <div className="w-full md:w-1/2 p-8 bg-amber-50/50 border-r border-amber-100/50 relative">
                  <div className="flex justify-between items-center mb-6 border-b border-indigo-100 pb-4">
                    <h2 className="text-3xl font-serif font-black text-indigo-900">Profile Summary</h2>
                    <button
                      onClick={() => setIsEditingKundali(!isEditingKundali)}
                      className="text-sm font-semibold flex items-center gap-1 px-3 py-1.5 rounded-full border border-indigo-200 text-indigo-600 hover:bg-indigo-50 transition-colors"
                    >
                      {isEditingKundali ? "Cancel Edit" : <><Edit className="w-4 h-4" /> Edit</>}
                    </button>
                  </div>

                  {(() => {
                    let ascendant = "Unknown", sunSign = "Unknown", moonSign = "Unknown", moonDegree = 0;
                    const positions = Array.isArray(reportData.planet_positions)
                      ? reportData.planet_positions
                      : Object.values(reportData.planet_positions || {});

                    positions.forEach(p => {
                      const pname = p.name || p.planet;
                      if (pname === "Ascendant" || pname === "Lagna") {
                        ascendant = p.sign || p.sign_name || p.rashi || "Unknown";
                      }
                      if (pname === "Sun") sunSign = p.sign || p.sign_name || p.rashi || "Unknown";
                      if (pname === "Moon") {
                        moonSign = p.sign || p.sign_name || p.rashi || "Unknown";
                        moonDegree = p.degree || p.normDegree || 0;
                      }
                    });

                    // Fallback for Ascendant from charts.houses if not found in planet_positions
                    if (ascendant === "Unknown" && reportData.charts?.houses) {
                      const d1Houses = reportData.charts.houses || reportData.charts.D1?.houses;
                      if (d1Houses && d1Houses[1]) {
                        ascendant = d1Houses[1].sign || d1Houses[1].sign_name || "Unknown";
                      }
                    }

                    const NAKSHATRAS = ["Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati"];
                    const nak_index = Math.floor((moonDegree * 60) / 800);
                    const birthNakshatra = NAKSHATRAS[nak_index] || "Unknown";

                    let currentDasha = "Unknown";

                    // Try to get from dasha.current directly first
                    if (reportData.dasha?.current) {
                      const md = reportData.dasha.current.mahadasha || reportData.dasha.current;
                      const mdLord = md.lord || md.planet || md.name || "Unknown";
                      const ad = reportData.dasha.current.antardasha;
                      const adLord = ad ? (ad.lord || ad.planet || ad.name) : null;
                      currentDasha = adLord ? `${mdLord} - ${adLord}` : mdLord;
                    }

                    // Fallback to finding from list
                    if (currentDasha === "Unknown") {
                      const dashaList = reportData.dasha?.list || reportData.dashas || [];
                      if (dashaList.length > 0) {
                        const nowJD = (new Date().getTime() / 86400000) + 2440587.5; // current julian date approx
                        const active = dashaList.find(d => d.start_jd <= nowJD && d.end_jd >= nowJD);
                        if (active) {
                          const mdLord = active.lord || active.planet || active.name || "Unknown";
                          let adLord = null;
                          if (active.antardashas && active.antardashas.length > 0) {
                            const activeAD = active.antardashas.find(ad => ad.start_jd <= nowJD && ad.end_jd >= nowJD);
                            if (activeAD) adLord = activeAD.lord || activeAD.planet || activeAD.name;
                          }
                          currentDasha = adLord ? `${mdLord} - ${adLord}` : mdLord;
                        }
                      }
                    }

                    const doshas = [];
                    if (reportData.manglik?.is_present || reportData.manglik?.is_manglik) doshas.push("Manglik Dosha");
                    if (reportData.kalsarp?.is_present || reportData.kalsarp?.present) doshas.push("Kalsarp Dosha");
                    if (reportData.pitra_dosha?.is_present) doshas.push("Pitra Dosha");
                    const doshaStr = doshas.length > 0 ? doshas.join(", ") : "No Major Doshas Detected";

                    if (isEditingKundali) {
                      return (
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-600 block">{t('name')}</label>
                            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none" />
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-600 block">{t('date_of_birth')}</label>
                            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none" />
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-600 block">{t('time_of_birth')}</label>
                            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none" />
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-600 block">{t('location')}</label>
                            <PlaceAutocomplete value={latLon?.display_name || ""} onSelect={onPlaceSelected} />
                          </div>

                          <div className="pt-6">
                            <button
                              onClick={(e) => {
                                setIsEditingKundali(false);
                                handleSubmit({ preventDefault: () => { } });
                              }}
                              disabled={isSubmitting}
                              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg transition-colors flex items-center justify-center gap-2 shadow-lg"
                            >
                              {isSubmitting ? "Generating..." : "Save & Regenerate Kundali"}
                            </button>
                            <p className="text-xs text-center text-slate-500 mt-3">This will update your main profile and regenerate the chart.</p>
                          </div>
                        </div>
                      );
                    }

                    const formattedDate = date ? date.split("-").reverse().join("-") : "";

                    return (
                      <div className="space-y-4">
                        <div className="flex justify-between border-b border-amber-100 pb-2"><span className="font-semibold text-slate-600">Name:</span> <span className="font-bold text-slate-800">{name || "Native"}</span></div>
                        <div className="flex justify-between border-b border-amber-100 pb-2"><span className="font-semibold text-slate-600">Date of Birth:</span> <span className="font-bold text-slate-800">{formattedDate}</span></div>
                        <div className="flex justify-between border-b border-amber-100 pb-2"><span className="font-semibold text-slate-600">Time:</span> <span className="font-bold text-slate-800">{time}</span></div>
                        <div className="flex justify-between border-b border-amber-100 pb-2"><span className="font-semibold text-slate-600">Location:</span> <span className="font-bold text-slate-800 text-right max-w-[200px] truncate" title={latLon?.display_name}>{latLon?.display_name}</span></div>
                        <div className="flex justify-between border-b border-amber-100 pb-2"><span className="font-semibold text-slate-600">Ascendant:</span> <span className="font-bold text-slate-800">{ascendant}</span></div>
                        <div className="flex justify-between border-b border-amber-100 pb-2"><span className="font-semibold text-slate-600">Sun Sign:</span> <span className="font-bold text-slate-800">{sunSign}</span></div>
                        <div className="flex justify-between border-b border-amber-100 pb-2"><span className="font-semibold text-slate-600">Moon Sign:</span> <span className="font-bold text-slate-800">{moonSign}</span></div>
                        <div className="flex justify-between border-b border-amber-100 pb-2"><span className="font-semibold text-slate-600">Birth Nakshatra:</span> <span className="font-bold text-slate-800">{birthNakshatra}</span></div>
                        <div className="flex justify-between border-b border-amber-100 pb-2"><span className="font-semibold text-slate-600">Current Dasha:</span> <span className="font-bold text-slate-800">{currentDasha}</span></div>
                        <div className="flex justify-between pb-2"><span className="font-semibold text-slate-600">Doshas:</span> <span className="font-bold text-red-600 text-right">{doshaStr}</span></div>
                      </div>
                    );
                  })()}
                </div>

                {/* Right Side: Lagna Chart */}
                <div className="w-full md:w-1/2 p-6 flex flex-col items-center justify-center bg-white min-h-[400px]">
                  {reportData.charts ? (
                    <div className="w-full h-full max-w-md mx-auto aspect-square relative">
                      <ZodiacChart
                        houses={reportData.charts?.houses || reportData.charts?.D1?.houses || []}
                        currentTransit={reportData.current_transit || {}}
                        vimsopakaBala={reportData.vimsopaka_bala?.shodashavarga || reportData.vimsopaka_bala?.dasavarga || reportData.vimsopaka_bala?.shadvarga || {}}
                        variant="legacy"
                        defaultRect={false}
                        scaleText={1.3}
                        bgColor="rgba(245, 224, 222, 1)"
                        title="Lagna Kundali (D1)"
                      />
                    </div>
                  ) : (
                    <div className="text-slate-400 font-medium">Chart data unavailable</div>
                  )}
                </div>
              </div>
            </div>
          )}

          <footer className="w-full text-center py-8 text-slate-500 text-xs font-semibold mt-12 border-t border-slate-100">
            Copyright © 2026 Phanom Technologies. All Rights Reserved
          </footer>
        </div>
        {/* Right Panel */}
        <div className="hidden lg:flex lg:w-1/4 flex-col gap-3 overflow-y-auto pb-8 pl-2 custom-scrollbar">
          <div className="bg-white/90 backdrop-blur rounded-xl shadow p-4 border border-indigo-50">
            <h3 className="font-bold text-indigo-900 mb-3 border-b pb-2">Advanced Astrology & Tools</h3>
            <div className="flex flex-col gap-2">
              <button onClick={handleProtectedAction(handleOpenNumerology)} className="w-full text-left px-4 py-2 rounded-lg text-sm font-bold transition-all bg-rose-50 text-black shadow hover:bg-rose-600 hover:text-white flex items-center gap-2"><span>🔮</span> Numerology</button>
              <button onClick={handleProtectedAction(handleOpenFaceReading)} className="w-full text-left px-4 py-2 rounded-lg text-sm font-bold transition-all bg-rose-50 text-black shadow hover:bg-rose-600 hover:text-white flex items-center gap-2"><span>👤</span> Face Reading</button>
              <button onClick={handleProtectedAction(handleOpenPalmistry)} className="w-full text-left px-4 py-2 rounded-lg text-sm font-bold transition-all bg-rose-50 text-black shadow hover:bg-rose-600 hover:text-white flex items-center gap-2"><span>🖐️</span> Palmistry</button>
              <button onClick={handleProtectedAction(handleOpenTarotReading)} className="w-full text-left px-4 py-2 rounded-lg text-sm font-bold transition-all bg-rose-50 text-black shadow hover:bg-rose-600 hover:text-white flex items-center gap-2"><span>🔮</span> Tarot Card</button>
              <button onClick={handleProtectedAction(handleOpenVastu)} className="w-full text-left px-4 py-2 rounded-lg text-sm font-bold transition-all bg-rose-50 text-black shadow hover:bg-rose-600 hover:text-white flex items-center gap-2"><span>🏡</span> Vastu Shastra</button>

              <button onClick={handleProtectedAction(handleOpenPrashna)} className="w-full text-left px-4 py-2 rounded-lg text-sm font-bold transition-all bg-amber-100 text-black shadow hover:bg-amber-600 hover:text-white flex items-center gap-2"><span>🔮</span> {t('ask_prashna')}</button>
              <button onClick={handleProtectedAction(handleOpenAshtamangala)} className="w-full text-left px-4 py-2 rounded-lg text-sm font-bold transition-all bg-red-100 text-black shadow hover:bg-red-700 hover:text-white flex items-center gap-2"><span>🐚</span> Astamangala Prasna</button>
              <button onClick={handleProtectedAction(handleOpenKPAstrology)} className="w-full text-left px-4 py-2 rounded-lg text-sm font-bold transition-all bg-teal-100 text-black shadow hover:bg-teal-700 hover:text-white flex items-center gap-2"><span>⭐</span> KP Astrology</button>
              <button onClick={handleProtectedAction(handleOpenNadi)} className="w-full text-left px-4 py-2 rounded-lg text-sm font-bold transition-all bg-blue-100 text-black shadow hover:bg-blue-700 hover:text-white flex items-center gap-2"><span>📜</span> {t('nadi_astrology')}</button>
              <button onClick={handleProtectedAction(handleOpenGarga)} className="w-full text-left px-4 py-2 rounded-lg text-sm font-bold transition-all bg-purple-100 text-black shadow hover:bg-purple-700 hover:text-white flex items-center gap-2"><span>🕉️</span> Garg Shutra</button>

              <button onClick={handleProtectedAction(handleOpenBTR)} className="w-full text-left px-4 py-2 rounded-lg text-sm font-bold transition-all bg-indigo-100 text-black shadow hover:bg-indigo-700 hover:text-white flex items-center gap-2"><span>⏱️</span> Birth Time Rectification</button>
              <button onClick={handleProtectedAction(handleOpenMantra)} className="w-full text-left px-4 py-2 rounded-lg text-sm font-bold transition-all bg-teal-100 text-black shadow hover:bg-teal-700 hover:text-white flex items-center gap-2"><span>📿</span> {t('japa_mala')}</button>
              <button onClick={handleProtectedAction(handleOpenBrahmaMuhurt)} className="w-full text-left px-4 py-2 rounded-lg text-sm font-bold transition-all bg-orange-100 text-black shadow hover:bg-orange-700 hover:text-white flex items-center gap-2"><span>🌅</span> {t('brahma_muhurt')}</button>
              <button onClick={handleProtectedAction(() => window.open('/?kurma_chakra=true', 'KurmaChakraViewer', 'width=1100,height=800,menubar=no,toolbar=no,location=no,status=no'))} className="w-full text-left px-4 py-2 rounded-lg text-sm font-bold transition-all bg-indigo-100 text-black shadow hover:bg-indigo-700 hover:text-white flex items-center gap-2"><span>🐢</span> Kurma Chakra</button>
              <button onClick={handleProtectedAction(() => window.open('/?chaitra_chart=true', 'ChaitraChartViewer', 'width=1200,height=800,menubar=no,toolbar=no,location=no,status=no'))} className="w-full text-left px-4 py-2 rounded-lg text-sm font-bold transition-all bg-amber-100 text-black shadow hover:bg-amber-600 hover:text-white flex items-center gap-2"><span>👑</span> Chaitra Chart (Yearly)</button>
              <button onClick={handleProtectedAction(() => window.open('/?sanghatta=true', 'SanghattaDashboard', 'width=1000,height=800,menubar=no,toolbar=no,location=no,status=no,scrollbars=yes,resizable=yes'))} className="w-full text-left px-4 py-2 rounded-lg text-sm font-bold transition-all bg-rose-100 text-black shadow hover:bg-rose-600 hover:text-white flex items-center gap-2"><span>⚔️</span> Sanghatta Chakra</button>
            </div>
          </div>
        </div>

      </div>
    </div>


  );
}
