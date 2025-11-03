import React, { useState, useCallback, useEffect, useMemo } from 'react';
import {
  SafeAreaView,
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Pressable,
  FlatList,
  Alert
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import golf_courses from '../../course_data/courses.json';
// --- NEW: Import the club components from their own file ---
import { ClubEntryModal } from '../ClubComponents';

const processGolfData = (data) => {
  const playableCourses = [];
  data.golf_courses.forEach(facility => {
    if (facility.tees) {
      playableCourses.push({
        label: facility.name, value: facility.name, tees: facility.tees,
      });
    } else if (facility.courses) {
      facility.courses.forEach(subCourse => {
        playableCourses.push({
          label: `${facility.name} - ${subCourse.course_name}`,
          value: `${facility.name}-${subCourse.course_name}`,
          tees: subCourse.tees,
        });
      });
    }
  });
  return playableCourses;
};
const allPlayableCourses = processGolfData(golf_courses);

const Dropdown = ({ label, data, onSelect, selectedItem, disabled = false, isSearchable = false }) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredData = useMemo(() => {
    if (!searchQuery) return data;
    return data.filter(item => item.label.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [data, searchQuery]);

  const handleSelect = (item) => {
    onSelect(item);
    setModalVisible(false);
  };
  const openModal = () => {
    if (!disabled) {
      setSearchQuery('');
      setModalVisible(true);
    }
  };

  return (
    <View style={styles.dropdownWrapper}>
      <TouchableOpacity style={[styles.dropdownButton, disabled && styles.dropdownButtonDisabled]} onPress={openModal} disabled={disabled}>
        <Text style={styles.dropdownLabel} numberOfLines={1}>{selectedItem ? selectedItem.label : label}</Text>
        <Text style={styles.dropdownArrow}>▼</Text>
      </TouchableOpacity>
      <Modal transparent={true} visible={modalVisible} animationType="fade" onRequestClose={() => setModalVisible(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setModalVisible(false)}>
          <Pressable>
            <View style={styles.modalContent}>
              {isSearchable && (<TextInput style={styles.searchInput} placeholder="Search for a course..." placeholderTextColor="#9ca3af" value={searchQuery} onChangeText={setSearchQuery}/>)}
              <FlatList data={filteredData} keyExtractor={(item) => item.value} renderItem={({ item }) => (<TouchableOpacity style={styles.dropdownItem} onPress={() => handleSelect(item)}><Text>{item.label}</Text></TouchableOpacity>)} onStartShouldSetResponder={() => true}/>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

const ScorecardTable = ({ teeData, holeEntries, onScoreChange, onClubCellPress, playFormat }) => {
  const is18Holes = teeData?.hole_data?.length > 9;

  const { NUM_COLS, holeOffset, totalLabel, isFullRound } = useMemo(() => {
    if (is18Holes && playFormat === '18') return { NUM_COLS: 22, holeOffset: 0, totalLabel: '', isFullRound: true };
    if (is18Holes && playFormat === 'back9') return { NUM_COLS: 11, holeOffset: 9, totalLabel: 'In', isFullRound: false };
    return { NUM_COLS: 11, holeOffset: 0, totalLabel: 'Out', isFullRound: false };
  }, [is18Holes, playFormat]);
  
  const staticTotals = useMemo(() => {
    if (!teeData) return null;
    const holeData = teeData.hole_data;
    const outPar = holeData.slice(0, 9).reduce((sum, h) => sum + (h.par || 0), 0);
    const outDistance = holeData.slice(0, 9).reduce((sum, h) => sum + (h.distance || 0), 0);
    let inPar = 0, inDistance = 0;
    if (is18Holes) {
      inPar = holeData.slice(9, 18).reduce((sum, h) => sum + (h.par || 0), 0);
      inDistance = holeData.slice(9, 18).reduce((sum, h) => sum + (h.distance || 0), 0);
    }
    return {
      out: { par: outPar, distance: outDistance },
      in: { par: inPar, distance: inDistance },
      total: { par: outPar + inPar, distance: outDistance + inDistance },
    };
  }, [teeData, is18Holes]);

  const scoreTotals = useMemo(() => {
    const scores = holeEntries.map(entry => entry.score);
    const outScore = scores.slice(1, 10).reduce((sum, s) => sum + (parseInt(s) || 0), 0);
    let inScore = 0;
    if (is18Holes) inScore = scores.slice(11, 20).reduce((sum, s) => sum + (parseInt(s) || 0), 0);
    return { out: { score: outScore }, in: { score: inScore }, total: { score: outScore + inScore } };
  }, [holeEntries, is18Holes]);

  if (!teeData) return (<View style={styles.placeholderCard}><Text style={styles.placeholderText}>Please select a course and tee.</Text></View>);

  const getHeaderLabel = (cIndex) => {
    if (cIndex === 0) return 'Stat';
    if (isFullRound) {
      if (cIndex <= 9) return `${cIndex}`;
      if (cIndex === 10) return 'Out';
      if (cIndex <= 19) return `${cIndex - 1}`;
      if (cIndex === 20) return 'In';
      if (cIndex === 21) return 'Total';
    } else {
      if (cIndex <= 9) return `${cIndex + holeOffset}`;
      return totalLabel;
    }
  };

  return (
    <View style={styles.tableContainer}>
      <ScrollView horizontal={true} showsHorizontalScrollIndicator={false}>
        <View>
          <View style={styles.tableRow}>{Array.from({ length: NUM_COLS }).map((_, cIndex) => (<View key={`h-${cIndex}`} style={[styles.tableCell, styles.headerCell]}><Text style={styles.headerText}>{getHeaderLabel(cIndex)}</Text></View>))}</View>
          
          {["Distance", "Handicap", "Par"].map((rowLabel, rIndex) => (
            <View key={rIndex} style={styles.tableRow}>{Array.from({ length: NUM_COLS }).map((_, cIndex) => {
              let content = '';
              if (cIndex === 0) content = <Text style={styles.labelText}>{rowLabel}</Text>;
              else if (isFullRound) {
                if (cIndex === 10) content = (rowLabel === 'Par') ? staticTotals.out.par : (rowLabel === 'Distance') ? staticTotals.out.distance : '—';
                else if (cIndex === 20) content = (rowLabel === 'Par') ? staticTotals.in.par : (rowLabel === 'Distance') ? staticTotals.in.distance : '—';
                else if (cIndex === 21) content = (rowLabel === 'Par') ? staticTotals.total.par : (rowLabel === 'Distance') ? staticTotals.total.distance : '—';
              } else if (cIndex === 10) {
                const totals = playFormat === 'back9' ? staticTotals.in : staticTotals.out;
                content = (rowLabel === 'Par') ? totals.par : (rowLabel === 'Distance') ? totals.distance : '—';
              }

              if (content === '') {
                const holeIndex = isFullRound ? (cIndex < 10 ? cIndex - 1 : cIndex - 2) : (cIndex - 1 + holeOffset);
                const dataKey = rowLabel.toLowerCase();
                content = teeData.hole_data[holeIndex]?.[dataKey] ?? '';
              }
              const cellStyle = [styles.tableCell, styles.dataCell];
              if (cIndex === 0) cellStyle.push(styles.labelCol);
              if (cIndex > 9) cellStyle.push(styles.totalCol);
              return (<View key={`c-static-${rIndex}-${cIndex}`} style={cellStyle}>{typeof content === 'object' ? content : <Text style={cIndex > 9 ? styles.totalText : styles.dataText}>{content}</Text>}</View>);
            })}</View>
          ))}

          <View style={styles.tableRow}>{Array.from({ length: NUM_COLS }).map((_, cIndex) => {
            let content;
            if (cIndex === 0) content = <Text style={styles.labelText}>Score</Text>;
            else if (isFullRound) {
              if (cIndex === 10) content = scoreTotals.out.score;
              else if (cIndex === 20) content = scoreTotals.in.score;
              else if (cIndex === 21) content = scoreTotals.total.score;
            } else if (cIndex === 10) {
              content = playFormat === 'back9' ? scoreTotals.in.score : scoreTotals.out.score;
            }
            
            if (content === undefined) content = <TextInput style={styles.scoreInput} keyboardType="numeric" value={holeEntries[cIndex]?.score || ''} onChangeText={(text) => onScoreChange(cIndex, text)} placeholder="-"/>;
            
            const cellStyle = [styles.tableCell, styles.scoreRow];
            if (cIndex === 0) cellStyle.push(styles.labelCol);
            if (cIndex > 9) cellStyle.push(styles.totalCol);
            return (<View key={`c-score-${cIndex}`} style={cellStyle}>{typeof content === 'object' ? content : <Text style={styles.totalText}>{content}</Text>}</View>);
          })}</View>
          
          <View style={styles.tableRow}>
            {Array.from({ length: NUM_COLS }).map((_, cIndex) => {
              let content;
              if (cIndex === 0) content = <Text style={styles.labelText}>Clubs</Text>;
              else if (cIndex > 9) content = '—';
              else {
                const clubsString = holeEntries[cIndex]?.clubs.join(', ') || '-';
                content = (
                  <TouchableOpacity style={styles.clubInputButton} onPress={() => onClubCellPress(cIndex)}>
                    <Text style={styles.clubText} numberOfLines={1}>{clubsString}</Text>
                  </TouchableOpacity>
                );
              }
              const cellStyle = [styles.tableCell, styles.clubRow];
              if (cIndex === 0) cellStyle.push(styles.labelCol);
              if (cIndex > 9) cellStyle.push(styles.totalCol);
              return (<View key={`c-club-${cIndex}`} style={cellStyle}>{typeof content === 'object' ? content : <Text style={styles.dataText}>{content}</Text>}</View>);
            })}
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const InteractiveScorecard = () => {
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [selectedTee, setSelectedTee] = useState(null);
  const [holeEntries, setHoleEntries] = useState([]);
  const [playFormat, setPlayFormat] = useState('18');
  const [saveStatus, setSaveStatus] = useState('');
  const [editingClubsForHole, setEditingClubsForHole] = useState(null);

  const is18HoleCourseSelected = selectedTee?.hole_data?.length > 9;
  
  useEffect(() => {
    const initialEntries = Array.from({ length: 22 }).map(() => ({ score: '', clubs: [] }));
    setHoleEntries(initialEntries);
  }, [selectedTee, playFormat]);

  const handleScoreChange = (holeIndex, newScore) => {
    setHoleEntries(prevEntries => {
      const newEntries = [...prevEntries];
      const scoreNum = parseInt(newScore) || 0;
      const oldClubs = newEntries[holeIndex]?.clubs || [];
      const newClubs = Array.from({ length: scoreNum }).map((_, i) => oldClubs[i] || '');
      newEntries[holeIndex] = { score: newScore.replace(/[^0-9]/g, ''), clubs: newClubs };
      return newEntries;
    });
  };

  const handleSaveClubs = (newClubs) => {
    setHoleEntries(prevEntries => {
      const newEntries = [...prevEntries];
      newEntries[editingClubsForHole] = { ...newEntries[editingClubsForHole], clubs: newClubs };
      return newEntries;
    });
    setEditingClubsForHole(null);
  };

  const handleCourseSelect = (course) => {
    setSelectedCourse(course);
    setSelectedTee(null);
    setPlayFormat('18');
  };
  
  const handleTeeSelect = (tee) => {
    setSelectedTee(tee);
    if (tee?.hole_data?.length <= 9) setPlayFormat('front9');
    else setPlayFormat('18');
  };

  const handleSaveScore = async () => {
    if (!selectedCourse || !selectedTee) {
      setSaveStatus('Please select a course and tee first.');
      setTimeout(() => setSaveStatus(''), 3000);
      return;
    }
    const scores = holeEntries.map(e => e.score);
    const outScore = scores.slice(1, 10).reduce((sum, s) => sum + (parseInt(s) || 0), 0);
    const inScore = is18HoleCourseSelected ? scores.slice(11, 20).reduce((sum, s) => sum + (parseInt(s) || 0), 0) : 0;
    
    let finalScore;
    if (playFormat === 'front9') finalScore = outScore;
    else if (playFormat === 'back9') finalScore = inScore;
    else finalScore = outScore + inScore;

    const roundData = {
      id: `round_${new Date().getTime()}`, courseName: selectedCourse.label, teeName: selectedTee.label,
      date: new Date().toISOString(), finalScore: finalScore, playFormat: playFormat,
      holeData: selectedTee.hole_data, holeEntries: holeEntries,
    };

    try {
      const existingRoundsJSON = await AsyncStorage.getItem('savedRounds');
      const existingRounds = existingRoundsJSON ? JSON.parse(existingRoundsJSON) : [];
      existingRounds.push(roundData);
      await AsyncStorage.setItem('savedRounds', JSON.stringify(existingRounds));
      setSaveStatus('Round saved successfully!');
    } catch (error) {
      setSaveStatus('Error: Could not save round.');
    }
    setTimeout(() => setSaveStatus(''), 3000);
  };
  
  const availableTees = selectedCourse ? selectedCourse.tees : [];
  const teeOptions = availableTees.map(tee => ({
    label: `${tee.tee_name} (${tee.total_distance} yds)`, value: tee.tee_name, ...tee
  }));

  return (
    <SafeAreaView style={styles.appContainer}>
      <ScrollView contentContainerStyle={styles.appScrollView} keyboardShouldPersistTaps="handled">
        <View style={styles.appHeader}>
          <Text style={styles.appTitle}>Interactive Golf Scorecard</Text>
          <Text style={styles.appSubtitle}>Select a course, tee, and format to begin.</Text>
        </View>

        <View style={styles.controlsContainer}>
          <Dropdown label="1. Select a Course" data={allPlayableCourses} onSelect={handleCourseSelect} selectedItem={selectedCourse} isSearchable={true}/>
          <Dropdown label="2. Select Tees" data={teeOptions} onSelect={handleTeeSelect} selectedItem={selectedTee} disabled={!selectedCourse}/>
        </View>

        {is18HoleCourseSelected && (
          <View style={styles.formatSelectorContainer}>
            <TouchableOpacity onPress={() => setPlayFormat('front9')} style={[styles.formatButton, playFormat === 'front9' && styles.formatButtonActive]}><Text style={[styles.formatButtonText, playFormat === 'front9' && styles.formatButtonTextActive]}>Front 9</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => setPlayFormat('back9')} style={[styles.formatButton, playFormat === 'back9' && styles.formatButtonActive]}><Text style={[styles.formatButtonText, playFormat === 'back9' && styles.formatButtonTextActive]}>Back 9</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => setPlayFormat('18')} style={[styles.formatButton, playFormat === '18' && styles.formatButtonActive]}><Text style={[styles.formatButtonText, playFormat === '18' && styles.formatButtonTextActive]}>18 Holes</Text></TouchableOpacity>
          </View>
        )}

        <ScorecardTable 
            teeData={selectedTee} 
            holeEntries={holeEntries} 
            onScoreChange={handleScoreChange} 
            onClubCellPress={setEditingClubsForHole}
            playFormat={playFormat} 
        />
        
        {selectedTee && (
          <View style={styles.saveContainer}>
            <TouchableOpacity onPress={handleSaveScore} style={styles.saveButton}><Text style={styles.saveButtonText}>Save Round</Text></TouchableOpacity>
            <Text style={styles.saveStatusMessage}>{saveStatus}</Text>
          </View>
        )}
      </ScrollView>

      <ClubEntryModal
        visible={editingClubsForHole !== null}
        onClose={() => setEditingClubsForHole(null)}
        onSave={handleSaveClubs}
        holeData={{
          holeIndex: editingClubsForHole,
          ...(holeEntries[editingClubsForHole] || {})
        }}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  appContainer: { flex: 1, backgroundColor: '#f3f4f6' },
  appScrollView: { padding: 16, paddingBottom: 40 },
  appHeader: { marginBottom: 16, alignItems: 'center' },
  appTitle: { fontSize: 24, fontWeight: '800', color: '#4338ca' },
  appSubtitle: { color: '#6b7280', marginTop: 4 },
  controlsContainer: { marginBottom: 12, alignItems: 'center' },
  dropdownWrapper: { width: '100%', maxWidth: 320, marginBottom: 12 },
  dropdownButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#d1d5db', borderRadius: 12, padding: 12, elevation: 2 },
  dropdownButtonDisabled: { backgroundColor: '#e5e7eb' },
  dropdownLabel: { fontSize: 16, fontWeight: '500', color: '#1f2937' },
  dropdownArrow: { fontSize: 16, color: '#4b5563'},
  modalBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: { backgroundColor: 'white', borderRadius: 12, padding: 16, width: '90%', maxHeight: '70%', elevation: 5 },
  searchInput: { height: 40, borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, paddingHorizontal: 10, marginBottom: 10, fontSize: 16,},
  dropdownItem: { padding: 12, borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  placeholderCard: { backgroundColor: '#ffffff', borderRadius: 12, padding: 32, alignItems: 'center', elevation: 2 },
  placeholderText: { fontSize: 16, color: '#6b7280' },
  formatSelectorContainer: { flexDirection: 'row', justifyContent: 'center', marginVertical: 16, backgroundColor: '#e0e7ff', borderRadius: 12, padding: 4 },
  formatButton: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  formatButtonActive: { backgroundColor: '#4f46e5', elevation: 2 },
  formatButtonText: { fontWeight: '600', color: '#4338ca' },
  formatButtonTextActive: { color: '#ffffff' },
  tableContainer: { backgroundColor: '#ffffff', borderRadius: 12, overflow: 'hidden', elevation: 2 },
  tableRow: { flexDirection: 'row' },
  tableCell: { width: 75, height: 50, justifyContent: 'center', alignItems: 'center', borderRightWidth: 1, borderTopWidth: 1, borderColor: '#e5e7eb' },
  headerCell: { backgroundColor: '#4f46e5' },
  headerText: { color: '#ffffff', fontWeight: '700' },
  dataCell: {},
  dataText: { fontSize: 14 },
  labelCol: { backgroundColor: '#e0e7ff', width: 90 },
  labelText: { fontWeight: '600', color: '#3730a3' },
  totalCol: { backgroundColor: '#c7d2fe' },
  totalText: { fontWeight: '800', color: '#1e1b4b' },
  scoreRow: { backgroundColor: '#eff6ff' },
  scoreInput: { width: '100%', height: '100%', textAlign: 'center', fontSize: 16, fontWeight: 'bold' },
  clubRow: { backgroundColor: '#fafafa' },
  clubInputButton: { width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' },
  clubText: { fontSize: 12, color: '#3b82f6', paddingHorizontal: 2 },
  clubModalContent: { backgroundColor: 'white', borderRadius: 12, padding: 16, width: '90%', elevation: 5 },
  clubModalItem: { flex: 1, margin: 4, padding: 12, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f3f4f6', borderRadius: 8 },
  clubModalItemText: { fontSize: 16, fontWeight: '600' },
  clubEntryModalContent: { width: '90%', maxWidth: 400, backgroundColor: 'white', borderRadius: 12, padding: 20, elevation: 5, maxHeight: '80%' },
  clubEntryTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 16, textAlign: 'center' },
  clubEntryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  clubEntryLabel: { fontSize: 16, color: '#374151' },
  noClubsText: { textAlign: 'center', color: '#6b7280', marginVertical: 20 },
  doneButton: { backgroundColor: '#4f46e5', borderRadius: 8, padding: 12, marginTop: 20, alignItems: 'center' },
  doneButtonText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  saveContainer: { marginTop: 24, alignItems: 'center' },
  saveButton: { backgroundColor: '#16a34a', borderRadius: 8, paddingVertical: 12, paddingHorizontal: 24, elevation: 2 },
  saveButtonText: { color: 'white', fontWeight: '600', fontSize: 16 },
  saveStatusMessage: { marginTop: 12, color: '#166534', fontWeight: '500', height: 20 },
});

export default InteractiveScorecard;