import React, { useState, useCallback, useMemo } from 'react';
import {
  SafeAreaView,
  StyleSheet,
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Alert
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';

const RoundCard = ({ item, onPress }) => {
  const formattedDate = new Date(item.date).toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
  });

  const { toParString, toParStyle } = useMemo(() => {
    if (!item.holeData || !Array.isArray(item.holeData) || item.holeData.length === 0) {
      return { toParString: null, toParStyle: null };
    }
    let totalPar = 0;
    const is18Holes = item.holeData.length > 9;

    if (is18Holes && item.playFormat === 'back9') {
      totalPar = item.holeData.slice(9, 18).reduce((sum, hole) => sum + (hole.par || 0), 0);
    } else if (item.playFormat === 'front9') {
      totalPar = item.holeData.slice(0, 9).reduce((sum, hole) => sum + (hole.par || 0), 0);
    } else {
      totalPar = item.holeData.reduce((sum, hole) => sum + (hole.par || 0), 0);
    }
    const scoreToPar = item.finalScore - totalPar;

    if (scoreToPar > 0) return { toParString: `+${scoreToPar}`, toParStyle: styles.scoreOverPar };
    if (scoreToPar < 0) return { toParString: `${scoreToPar}`, toParStyle: styles.scoreUnderPar };
    if (scoreToPar === 0) return { toParString: 'E', toParStyle: styles.scoreEvenPar };
    return { toParString: null, toParStyle: null };
  }, [item]);

  return (
    <TouchableOpacity onPress={onPress} style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.courseName}>{item.courseName}</Text>
        <Text style={styles.teeName}>{item.teeName}</Text>
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.dateText}>{formattedDate}</Text>
        <View style={styles.scoreContainer}>
          {toParString && <Text style={[styles.toParText, toParStyle]}>{toParString}</Text>}
          <Text style={styles.finalScore}>{item.finalScore}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};


const RoundsListScreen = ({ navigation }) => {
  const [savedRounds, setSavedRounds] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadRounds = useCallback(async () => {
    setIsLoading(true);
    try {
      const roundsJSON = await AsyncStorage.getItem('savedRounds');
      const rounds = roundsJSON ? JSON.parse(roundsJSON) : [];
      rounds.sort((a, b) => new Date(b.date) - new Date(a.date));
      setSavedRounds(rounds);
    } catch (error) { console.error("Failed to load rounds:", error); } 
    finally { setIsLoading(false); }
  }, []);

  useFocusEffect(useCallback(() => { loadRounds(); }, [loadRounds]));
  
  const handleClearRounds = async () => {
      try {
          await AsyncStorage.removeItem('savedRounds');
          setSavedRounds([]);
          Alert.alert("Success", "All saved rounds have been deleted.");
      } catch (error) { Alert.alert("Error", "Could not clear saved rounds."); }
  };

  const confirmClearRounds = () => {
      Alert.alert(
          "Clear All Rounds?", "This action cannot be undone.",
          [
              { text: "Cancel", style: "cancel" },
              { text: "Delete All", style: "destructive", onPress: handleClearRounds }
          ]
      );
  };

  const averageToParString = useMemo(() => {
    const validRounds = savedRounds.filter(r => r.finalScore !== undefined && r.holeData && Array.isArray(r.holeData) && r.holeData.length > 0);
    if (validRounds.length === 0) return null;
    const totalToParSum = validRounds.reduce((totalSum, item) => {
      let totalPar = 0;
      const is18Holes = item.holeData.length > 9;
      if (is18Holes && item.playFormat === 'back9') totalPar = item.holeData.slice(9, 18).reduce((sum, h) => sum + (h.par || 0), 0);
      else if (item.playFormat === 'front9') totalPar = item.holeData.slice(0, 9).reduce((sum, h) => sum + (h.par || 0), 0);
      else totalPar = item.holeData.reduce((sum, h) => sum + (h.par || 0), 0);
      return totalSum + (item.finalScore - totalPar);
    }, 0);
    const average = totalToParSum / validRounds.length;
    if (average > 0) return `+${average.toFixed(1)}`;
    if (average < 0) return average.toFixed(1);
    return 'E';
  }, [savedRounds]);

  const averageScores = useMemo(() => {
    const validRounds = savedRounds.filter(r => r.finalScore !== undefined && r.playFormat);
    
    let nineHoleTotal = 0;
    let nineHoleCount = 0;
    let eighteenHoleTotal = 0;
    let eighteenHoleCount = 0;

    validRounds.forEach(round => {
      if (round.playFormat === 'front9' || round.playFormat === 'back9') {
        nineHoleTotal += round.finalScore;
        nineHoleCount++;
      } else if (round.playFormat === '18') {
        eighteenHoleTotal += round.finalScore;
        eighteenHoleCount++;
      }
    });

    return {
      avg9Hole: nineHoleCount > 0 ? (nineHoleTotal / nineHoleCount).toFixed(1) : null,
      avg18Hole: eighteenHoleCount > 0 ? (eighteenHoleTotal / eighteenHoleCount).toFixed(1) : null,
    };
  }, [savedRounds]);

  const handicapEstimate = useMemo(() => {
    const validRounds = savedRounds.filter(
      r => r.finalScore !== undefined && r.holeData && Array.isArray(r.holeData) && r.holeData.length > 0
    );
    if (validRounds.length < 3) {
      return null;
    }
    const differentials = validRounds.map(item => {
      let totalPar = 0;
      const is18Holes = item.holeData.length > 9;
      if (is18Holes && item.playFormat === 'back9') {
        totalPar = item.holeData.slice(9, 18).reduce((sum, hole) => sum + (hole.par || 0), 0);
      } else if (item.playFormat === 'front9') {
        totalPar = item.holeData.slice(0, 9).reduce((sum, hole) => sum + (hole.par || 0), 0);
      } else {
        totalPar = item.holeData.reduce((sum, hole) => sum + (hole.par || 0), 0);
      }
      return item.finalScore - totalPar;
    });
    differentials.sort((a, b) => a - b);
    const bestScores = differentials.slice(0, 5);
    const sumOfBest = bestScores.reduce((sum, score) => sum + score, 0);
    const estimate = sumOfBest / bestScores.length;

    return estimate.toFixed(1);
  }, [savedRounds]);

  const showHandicapInfo = () => {
    Alert.alert(
      "Simplified Handicap Estimate",
      "This is an unofficial handicap estimate. It is calculated by averaging the 'score to par' of your 5 best rounds.\n\nDisclaimer: This calculation does not use official USGA Course/Slope Ratings and is for informational purposes only."
    );
  };

  return (
    <SafeAreaView style={styles.appContainer}>
      <View style={styles.header}>
        <Text style={styles.appTitle}>Saved Rounds</Text>
        <View style={styles.statsRow}>
          {averageToParString && (
            <View style={styles.avgContainer}>
              <Text style={styles.avgLabel}>Avg to Par</Text>
              <Text style={styles.avgScore}>{averageToParString}</Text>
            </View>
          )}
          {averageScores.avg9Hole && (
            <View style={styles.avgContainer}>
              <Text style={styles.avgLabel}>9-Hole Avg</Text>
              <Text style={styles.avgScore}>{averageScores.avg9Hole}</Text>
            </View>
          )}
          {averageScores.avg18Hole && (
            <View style={styles.avgContainer}>
              <Text style={styles.avgLabel}>18-Hole Avg</Text>
              <Text style={styles.avgScore}>{averageScores.avg18Hole}</Text>
            </View>
          )}
          {handicapEstimate !== null && (
            <View style={styles.avgContainer}>
              <View style={styles.labelWithInfo}>
                <Text style={styles.avgLabel}>Handicap (Est.)</Text>
                <TouchableOpacity onPress={showHandicapInfo} style={styles.infoButton}>
                  <Text style={styles.infoIcon}>ⓘ</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.avgScore}>{handicapEstimate}</Text>
            </View>
          )}
        </View>
      </View>

      {isLoading ? (
        <View style={styles.centeredView}><Text style={styles.infoText}>Loading Rounds...</Text></View>
      ) : savedRounds.length === 0 ? (
        <View style={styles.centeredView}>
            <Text style={styles.infoText}>No saved rounds found.</Text>
        </View>
      ) : (
        <FlatList
          data={savedRounds}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <RoundCard 
              item={item} 
              onPress={() => navigation.navigate('ScorecardDetail', { round: item })}
            />
          )}
          contentContainerStyle={styles.listContainer}
        />
      )}
      
      {savedRounds.length > 0 && (
          <TouchableOpacity onPress={confirmClearRounds} style={styles.clearButton}>
              <Text style={styles.clearButtonText}>Clear All Rounds</Text>
          </TouchableOpacity>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
    appContainer: { flex: 1, backgroundColor: '#f3f4f6' },
    header: { padding: 16, paddingBottom: 8, backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb',},
    appTitle: { fontSize: 28, fontWeight: '800', color: '#1f2937',},
    statsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12, },
    avgContainer: { marginTop: 0, backgroundColor: '#e0e7ff', alignSelf: 'flex-start', paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, flexDirection: 'row', alignItems: 'center', },
    avgLabel: { fontSize: 12, fontWeight: '600', color: '#4338ca',},
    avgScore: { fontSize: 16, fontWeight: '800', color: '#4338ca', marginLeft: 6},
    labelWithInfo: { flexDirection: 'row', alignItems: 'center', },
    infoButton: { marginLeft: 4, },
    infoIcon: { fontSize: 14, color: '#6366f1', },
    listContainer: { padding: 16, paddingBottom: 80 },
    centeredView: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
    infoText: { fontSize: 18, color: '#6b7280' },
    card: { backgroundColor: '#ffffff', borderRadius: 12, padding: 16, marginBottom: 16, elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
    cardHeader: { borderBottomWidth: 1, borderBottomColor: '#e5e7eb', paddingBottom: 12, marginBottom: 12 },
    courseName: { fontSize: 18, fontWeight: '700', color: '#1f2937' },
    teeName: { fontSize: 14, color: '#6b7280', marginTop: 4 },
    cardBody: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    dateText: { fontSize: 14, color: '#4b5563' },
    scoreContainer: { flexDirection: 'row', alignItems: 'flex-end' },
    toParText: { fontSize: 20, fontWeight: '700', marginRight: 10,},
    scoreUnderPar: { color: '#2563eb', },
    scoreOverPar: { color: '#dc2626', },
    scoreEvenPar: { color: '#4b5563', },
    finalScore: { fontSize: 28, fontWeight: '800', color: '#4338ca', lineHeight: 30 },
    clearButton: { backgroundColor: '#ef4444', margin: 16, alignItems: 'center', padding: 12, borderRadius: 8, position: 'absolute', bottom: 0, left: 0, right: 0 },
    clearButtonText: { color: 'white', fontWeight: '600' },
});

export default RoundsListScreen;