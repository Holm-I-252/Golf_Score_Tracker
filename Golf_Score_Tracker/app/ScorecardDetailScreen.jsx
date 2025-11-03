import React, { useMemo } from 'react';
import {
  SafeAreaView,
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ScorecardDetailScreen = ({ route, navigation }) => {
  const { round } = route.params;
  // Destructure with fallbacks to prevent crashes on older saved data
  const { scores, holeData, finalScore, playFormat, holeEntries = [] } = round;

  // Check if this round has the necessary data to display Par and Club rows
  const hasParData = holeData && Array.isArray(holeData) && holeData.length > 0;
  // Check if club data exists - Use holeEntries, as 'scores' might be the old format
  const hasClubData = holeEntries && Array.isArray(holeEntries) && holeEntries.length > 0;
  const is18Holes = hasParData && holeData.length > 9;
  const NUM_COLS = is18Holes && playFormat === '18' ? 22 : 11;

  const totals = useMemo(() => {
    // Determine the source of score data (new format vs old format)
    const scoreArray = hasClubData ? holeEntries.map(e => e.score) : scores;

    // Score totals are always calculated.
    const outScore = (scoreArray || []).slice(1, 10).reduce((sum, s) => sum + (parseInt(s) || 0), 0);
    const inScore = is18Holes ? (scoreArray || []).slice(11, 20).reduce((sum, s) => sum + (parseInt(s) || 0), 0) : 0;

    let parTotals = {};
    if (hasParData) {
      const outPar = holeData.slice(0, 9).reduce((sum, h) => sum + (h.par || 0), 0);
      const inPar = is18Holes ? holeData.slice(9, 18).reduce((sum, h) => sum + (h.par || 0), 0) : 0;
      parTotals = {
        out: { par: outPar }, in: { par: inPar }, total: { par: outPar + inPar },
      };
    }
    return {
      out: { ...parTotals.out, score: outScore },
      in: { ...parTotals.in, score: inScore },
      total: { ...parTotals.total, score: finalScore }, // Use the pre-calculated finalScore
    };
  }, [round, hasParData, hasClubData, is18Holes, finalScore]);

  const handleDelete = async () => {
    try {
      const existingRoundsJSON = await AsyncStorage.getItem('savedRounds');
      let existingRounds = existingRoundsJSON ? JSON.parse(existingRoundsJSON) : [];
      const newRounds = existingRounds.filter(item => item.id !== round.id);
      await AsyncStorage.setItem('savedRounds', JSON.stringify(newRounds));
      Alert.alert("Success", "Round has been deleted.");
      navigation.goBack();
    } catch (error) {
      console.error("Failed to delete round:", error);
      Alert.alert("Error", "Could not delete the round.");
    }
  };

  const confirmDelete = () => {
    Alert.alert(
      "Delete Round?", "This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: handleDelete }
      ]
    );
  };

  const getHeaderLabel = (cIndex) => {
    const holeOffset = playFormat === 'back9' ? 9 : 0;
    const isFullRound = playFormat === '18' && is18Holes;
    if (cIndex === 0) return 'Stat';
    if (isFullRound) {
      if (cIndex <= 9) return `${cIndex}`; if (cIndex === 10) return 'Out'; if (cIndex <= 19) return `${cIndex - 1}`; if (cIndex === 20) return 'In'; if (cIndex === 21) return 'Total';
    } else {
      if (cIndex <= 9) return `${cIndex + holeOffset}`; return playFormat === 'back9' ? 'In' : 'Out';
    }
  };

  const clubCounts = useMemo(() => {
    if (!hasClubData) return null;
    const counts = {};
    for (let i = 1; i < holeEntries.length; i++) {
      const entry = holeEntries[i];
      if (entry && entry.clubs && Array.isArray(entry.clubs)) {
        entry.clubs.forEach(club => { if (club) counts[club] = (counts[club] || 0) + 1; });
      }
    }
    return Object.entries(counts).map(([club, count]) => ({ club, count })).sort((a, b) => b.count - a.count);
  }, [holeEntries]);

  return (
    <SafeAreaView style={styles.appContainer}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.detailsHeader}>
          <Text style={styles.courseName}>{round.courseName}</Text>
          <Text style={styles.teeName}>{round.teeName}</Text>
          <Text style={styles.dateText}>{new Date(round.date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</Text>
        </View>

        <View style={styles.tableContainer}>
          <ScrollView horizontal={true} showsHorizontalScrollIndicator={false}>
            <View>
              {/* Header Row */}
              <View style={styles.tableRow}>
                {Array.from({ length: NUM_COLS }).map((_, cIndex) => (
                  <View key={`h-${cIndex}`} style={[styles.tableCell, styles.headerCell]}>
                    <Text style={styles.headerText}>{getHeaderLabel(cIndex)}</Text>
                  </View>
                ))}
              </View>

              {/* Par Row (Conditional) */}
              {hasParData && (
                <View style={styles.tableRow}>
                  {Array.from({ length: NUM_COLS }).map((_, cIndex) => {
                    let content = '';
                    const isFullRound = playFormat === '18' && is18Holes;
                    const holeOffset = playFormat === 'back9' ? 9 : 0;
                    if (cIndex === 0) content = 'Par';
                    else if (cIndex === 10) content = totals.out.par ?? '-'; // Use nullish coalescing for safety
                    else if (isFullRound && cIndex === 20) content = totals.in.par ?? '-';
                    else if (isFullRound && cIndex === 21) content = totals.total.par ?? '-';
                    else {
                      const holeIndex = isFullRound ? (cIndex < 10 ? cIndex - 1 : cIndex - 2) : (cIndex - 1 + holeOffset);
                      content = holeData[holeIndex]?.par ?? '-';
                    }
                    const cellStyle = [styles.tableCell, styles.dataCell];
                    if (cIndex === 0) cellStyle.push(styles.labelCol);
                    if (cIndex > 9) cellStyle.push(styles.totalCol);
                    return (<View key={`c-par-${cIndex}`} style={cellStyle}><Text style={cIndex === 0 ? styles.labelText : styles.dataText}>{content}</Text></View>);
                  })}
                </View>
              )}

              {/* Score Row */}
              <View style={styles.tableRow}>
                {Array.from({ length: NUM_COLS }).map((_, cIndex) => {
                  let content = '';
                  const isFullRound = playFormat === '18' && is18Holes;
                  const holeOffset = playFormat === 'back9' ? 9 : 0;
                  const scoreArray = hasClubData ? holeEntries.map(e => e.score) : scores;

                  if (cIndex === 0) content = 'Score';
                  else if (cIndex === 10) content = totals.out.score ?? '-';
                  else if (isFullRound && cIndex === 20) content = totals.in.score ?? '-';
                  else if (isFullRound && cIndex === 21) content = totals.total.score ?? '-';
                  else {
                    // Adjust index based on whether it's 18 holes or 9 holes view
                    const holeIndex = isFullRound ? cIndex : (cIndex < 10 ? cIndex + holeOffset : cIndex); // Adjust for Out/In column shift if needed

                    // Handle edge cases where scoreArray might be unexpectedly short
                     if (scoreArray && holeIndex < scoreArray.length) {
                         content = scoreArray[holeIndex] || '-';
                     } else {
                         content = '-'; // Default if index is out of bounds
                     }
                  }
                  const cellStyle = [styles.tableCell, styles.dataCell, styles.scoreRow];
                  if (cIndex === 0) cellStyle.push(styles.labelCol);
                  if (cIndex > 9) cellStyle.push(styles.totalCol);
                  return (<View key={`c-score-${cIndex}`} style={cellStyle}><Text style={cIndex === 0 ? styles.labelText : styles.dataText}>{content}</Text></View>);
                })}
              </View>

              {/* Clubs Row (Conditional) */}
              {hasClubData && (
                 <View style={styles.tableRow}>
                    {Array.from({ length: NUM_COLS }).map((_, cIndex) => {
                      let content = '—';
                      const isFullRound = playFormat === '18' && is18Holes;
                      const holeOffset = playFormat === 'back9' ? 9 : 0;

                      if (cIndex === 0) {
                        content = 'Clubs';
                      } else if (cIndex > 9 && !isFullRound) { // Single Total col for 9-hole view
                         content = '—';
                      } else if (isFullRound && (cIndex === 10 || cIndex === 20 || cIndex === 21)) { // Total cols for 18-hole view
                         content = '—';
                      }
                       else {
                        // Adjust index based on whether it's 18 holes or 9 holes view
                        const holeIndex = isFullRound ? cIndex : (cIndex < 10 ? cIndex + holeOffset : cIndex);

                         // Handle edge cases
                        if (holeEntries && holeIndex < holeEntries.length) {
                             const entry = holeEntries[holeIndex];
                             content = entry?.clubs?.join(', ') || '-';
                        } else {
                             content = '-';
                        }
                      }

                      const cellStyle = [styles.tableCell, styles.clubRow];
                      if(cIndex === 0) cellStyle.push(styles.labelCol);
                      if(cIndex > 9) cellStyle.push(styles.totalCol);

                      return (
                        <View key={`c-club-${cIndex}`} style={cellStyle}>
                          <Text style={cIndex === 0 ? styles.labelText : styles.clubText} numberOfLines={1}>{content}</Text>
                        </View>
                      );
                    })}
                 </View>
              )}
            </View>
          </ScrollView>
        </View>
        
        {clubCounts && clubCounts.length > 0 && (
          <View style={styles.statsContainer}>
            <Text style={styles.statsTitle}>Club Usage</Text>
            <View style={styles.clubCountGrid}>
              {clubCounts.map(({ club, count }) => (<View key={club} style={styles.clubCountItem}><Text style={styles.clubCountClub}>{club}</Text><Text style={styles.clubCountCount}>{count}</Text></View>))}
            </View>
          </View>
        )}

        <View style={styles.buttonContainer}><TouchableOpacity onPress={confirmDelete} style={styles.deleteButton}><Text style={styles.deleteButtonText}>Delete Round</Text></TouchableOpacity></View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  appContainer: { flex: 1, backgroundColor: '#f3f4f6' },
  scrollContent: { paddingBottom: 40 },
  detailsHeader: { padding: 20, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  courseName: { fontSize: 22, fontWeight: 'bold', color: '#1f2937', textAlign: 'center' },
  teeName: { fontSize: 16, color: '#6b7280', marginTop: 4 },
  dateText: { fontSize: 14, color: '#4b5563', marginTop: 8 },
  tableContainer: { margin: 16, backgroundColor: '#ffffff', borderRadius: 12, overflow: 'hidden', elevation: 2 },
  tableRow: { flexDirection: 'row' },
  tableCell: { width: 60, height: 50, justifyContent: 'center', alignItems: 'center', borderRightWidth: 1, borderTopWidth: 1, borderColor: '#e5e7eb' },
  headerCell: { backgroundColor: '#4f46e5' },
  headerText: { color: '#ffffff', fontWeight: '700' },
  dataCell: {},
  dataText: { fontSize: 16, fontWeight: '500' },
  labelCol: { backgroundColor: '#e0e7ff', width: 80 },
  labelText: { fontWeight: '700', color: '#3730a3' },
  totalCol: { backgroundColor: '#c7d2fe' },
  scoreRow: { backgroundColor: '#f0f9ff' },
  clubRow: { backgroundColor: '#fafafa', height: 40 },
  clubText: { fontSize: 10, color: '#6b7280', paddingHorizontal: 2 },
  statsContainer: { marginHorizontal: 16, marginTop: 24, backgroundColor: '#ffffff', borderRadius: 12, padding: 16, elevation: 2,},
  statsTitle: { fontSize: 18, fontWeight: 'bold', color: '#1f2937', marginBottom: 12,},
  clubCountGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-start',},
  clubCountItem: { backgroundColor: '#eef2ff', borderRadius: 6, paddingVertical: 6, paddingHorizontal: 10, margin: 4, minWidth: 50, alignItems: 'center',},
  clubCountClub: { fontSize: 14, fontWeight: 'bold', color: '#4338ca',},
  clubCountCount: { fontSize: 12, color: '#6b7280', marginTop: 2,},
  buttonContainer: { marginTop: 24, paddingHorizontal: 16, },
  deleteButton: { backgroundColor: '#ef4444', padding: 15, borderRadius: 12, alignItems: 'center', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.2, shadowRadius: 1.41 },
  deleteButtonText: { color: 'white', fontWeight: 'bold', fontSize: 16, },
});

export default ScorecardDetailScreen;