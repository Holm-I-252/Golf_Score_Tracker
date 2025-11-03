import React from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';

let totalScore = 0

const Table = ({ data, headers }) => {
  const [inputs, setInputs] = React.useState(
    data.map(row => row.slice(0, 10).map(cell => cell.toString()))
  );

  const handleInputChange = (rowIndex, cellIndex, value) => {
    const updatedInputs = inputs.map((row, rIdx) =>
      row.map((cell, cIdx) =>
        rIdx === rowIndex && cIdx === cellIndex ? value.replace(/[^0-9]/g, '') : cell
      )
    );
    setInputs(updatedInputs);
  };

  const getRowSum = (row) => {
    return row.reduce((sum, val) => sum + (parseInt(val, 11) || 0), 0);
  };

  
// const getTotalSum = () => {
//   return inputs.reduce((total, row) => total + getRowSum(row), 0);
// };


  const toPar = ( par) => {
    totalScore = getRowSum(inputs[3]);
    return totalScore - par
  }

  return (
    <View> 
    <View  style={styles.header}>
      <Text style={styles.text}>Score Tracker</Text>
    </View>
    <View style={styles.table}>
      {/* Header Row */}
      <View style={styles.row}>
        {headers.slice(0, 10).map((header, index) => (
          <Text key={index} style={[styles.cell, styles.header]}>
            {header}
          </Text>
        ))}
        <Text style={[styles.cell, styles.header]}>Out</Text>
      </View>

      {/* Data Rows */}
      {inputs.map((rowInputs, rowIndex) => (
        <View key={rowIndex} style={styles.row}>
          {rowInputs.map((cellData, cellIndex) => (
            <TextInput
              key={cellIndex}
              style={styles.cell}
              value={cellData}
              keyboardType="numeric"
              onChangeText={value => handleInputChange(rowIndex, cellIndex, value)}
              maxLength={2}
            />
          ))}
          <Text style={styles.cell}>
            {getRowSum(rowInputs)}
          </Text>
        </View>
      ))}
      <View>
        <Text style={styles.toPar}>To Par: {toPar(getRowSum(inputs[0]), 36)}</Text>
      </View>
    </View>
    </View>
  );
};

const styles = StyleSheet.create({
    text: {
    fontSize: 20,
    color: '#ccc',
    },
  table: {
    margin: 20,
    borderWidth: 1,
    borderColor: '#ccc',
  },
  row: {
    flexDirection: 'row',
  },
  cell: {
    flex: 1,
    padding: 10,
    borderWidth: 1,
    borderColor: '#ccc',
    textAlign: 'center',
    color: '#fff',
  },
  toPar: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 20,
    marginBottom: 20,
    textAlign: 'center',
  },
  header: {
    backgroundColor: 'darkgreen',
    fontWeight: 'bold',
    color: '#000',
    textAlign: 'center',
    padding: 10,
  },
  text: {
    fontSize: 30,
    color: '#fff',
    textAlign: 'center',
  },
});

export default Table;
