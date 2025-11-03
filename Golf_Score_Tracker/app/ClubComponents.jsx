import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Modal,
  Pressable,
  FlatList,
  ScrollView,
  Dimensions
} from 'react-native';

const screenHeight = Dimensions.get('window').height;

const CLUB_OPTIONS = [
  'DR', '3W', '5W', '7W', '9W', 'HY', '4I', '5I', '6I', '7I', 
  '8I', '9I', 'WE', 'UW', 'SW', 'PT'
].map(club => ({ label: club, value: club }));

export const ClubDropdown = ({ value, onSelect }) => {
  const [modalVisible, setModalVisible] = useState(false);

  const handleSelect = (club) => {
    onSelect(club.value);
    setModalVisible(false);
  };

  return (
    <View>
      <TouchableOpacity style={styles.clubInputButton} onPress={() => setModalVisible(true)}>
        <Text style={styles.clubInputText}>{value || 'Club'}</Text>
      </TouchableOpacity>
      <Modal transparent={true} visible={modalVisible} animationType="fade" onRequestClose={() => setModalVisible(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setModalVisible(false)}>
          <Pressable>
            <View style={styles.clubModalContent}>
              <FlatList
                data={CLUB_OPTIONS}
                keyExtractor={(item) => item.value}
                renderItem={({ item }) => (
                  <TouchableOpacity style={styles.clubModalItem} onPress={() => handleSelect(item)}>
                    <Text style={styles.clubModalItemText}>{item.label}</Text>
                  </TouchableOpacity>
                )}
                numColumns={4}
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

export const ClubEntryModal = ({ visible, holeData, onClose, onSave }) => {
  const [clubs, setClubs] = useState([]);
  const score = parseInt(holeData?.score) || 0;

  useEffect(() => {
    if (visible) {
      setClubs(holeData.clubs || []);
    }
  }, [visible, holeData]);

  const handleClubSelect = (strokeIndex, clubValue) => {
    const newClubs = [...clubs];
    newClubs[strokeIndex] = clubValue;
    setClubs(newClubs);
  };

  if (!visible) {
    return null;
  }

  return (
    <Modal transparent={true} visible={true} animationType="slide">
      <View style={styles.modalBackdrop}>
        <View 
          style={styles.clubEntryModalContent}
          // Prevents taps inside the modal content from closing it
          onStartShouldSetResponder={() => true} 
        >
          <Text style={styles.clubEntryTitle}>Clubs for Hole {holeData.holeIndex}</Text>
          
          {score > 0 ? (
            /* --- THE FIX ---
               Applying `flexGrow: 1` directly to the ScrollView tells it to expand
               and fill the available vertical space within its parent flex container.
            */
            <ScrollView style={{ flexGrow: 1,}}>
              {Array.from({ length: score }).map((_, strokeIndex) => (
                <View key={strokeIndex} style={styles.clubEntryRow}>
                  <Text style={styles.clubEntryLabel}>Stroke {strokeIndex + 1}</Text>
                  <ClubDropdown
                    value={clubs[strokeIndex] || ''}
                    onSelect={(club) => handleClubSelect(strokeIndex, club)}
                  />
                </View>
              ))}
            </ScrollView>
          ) : (
            // Apply flexGrow here too so the "no clubs" text is vertically centered
            <View style={{ flexGrow: 1, justifyContent: 'center' }}>
               <Text style={styles.noClubsText}>Enter a score to add clubs.</Text>
            </View>
          )}

          <TouchableOpacity style={styles.doneButton} onPress={() => onSave(clubs)}>
            <Text style={styles.doneButtonText}>Done</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeButtonText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  clubInputButton: { 
    width: 100, 
    paddingVertical: 8,
    justifyContent: 'center', 
    alignItems: 'center',
    backgroundColor: '#eef2ff',
    borderRadius: 6,
  },
  clubInputText: { fontSize: 14, color: '#374151' },
  clubModalContent: { backgroundColor: 'white', borderRadius: 12, padding: 16, width: '90%', elevation: 5, width: 300, },
  clubModalItem: { flex: 1, margin: 4, padding: 12, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f3f4f6', borderRadius: 8,},
  clubModalItemText: { 
    fontSize: 16, 
    fontWeight: '600',
    color: '#1f2937',
  },
  modalBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)', },
  clubEntryModalContent: { 
    width: '90%', 
    maxWidth: 400, 
    backgroundColor: 'white', 
    borderRadius: 12, 
    padding: 20, 
    elevation: 5, 
    maxHeight: screenHeight * 0.7,
    flexDirection: 'column', // Children (Title, ScrollView, Buttons) stack vertically
    // Important: Prevent the container itself from shrinking unnecessarily
    minHeight: 200, // Give it a minimum height to prevent collapse
  },
  clubEntryTitle: { 
    fontSize: 20, 
    fontWeight: 'bold', 
    marginBottom: 10, 
    textAlign: 'center',
  },
  clubEntryRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    paddingVertical: 8, 
    paddingHorizontal: 4,
    borderBottomWidth: 1, 
    borderBottomColor: '#e5e7eb', 
  },
  clubEntryLabel: { 
    fontSize: 16, 
    color: '#374151', 
    flex: 1,
  },
  noClubsText: { 
    textAlign: 'center', 
    color: '#6b7280', 
    marginTop: 20 
  },
  doneButton: { 
    backgroundColor: '#4f46e5', 
    borderRadius: 8, 
    padding: 12, 
    marginTop: 10, 
    alignItems: 'center',
  },
  doneButtonText: { 
    color: 'white', 
    fontWeight: 'bold', 
    fontSize: 16 
  },
  closeButton: {
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    padding: 10,
    marginTop: 8,
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#4b5563',
    fontWeight: '600',
    fontSize: 16,
  },
});