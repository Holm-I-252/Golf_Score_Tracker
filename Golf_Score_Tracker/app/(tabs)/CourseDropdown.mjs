import React, { useState, useCallback, useRef, useEffect } from 'react';
// Assuming you have your courses.json data available in this variable
import golf_courses from '../../course_data/courses.json'; 

/**
 * Data Processing Function
 * This function processes the raw JSON data to handle the different course structures.
 * It creates a single, unified list of all playable courses.
 */
const processGolfData = (data) => {
  const playableCourses = [];

  data.golf_courses.forEach(facility => {
    // If the facility is a standard course with a 'tees' array
    if (facility.tees) {
      playableCourses.push({
        label: facility.name,
        value: facility.name,
        tees: facility.tees,
      });
    } 
    // If the facility has multiple sub-courses (like Stonebridge)
    else if (facility.courses) {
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

/**
 * Dropdown Component (No changes needed here)
 */
const Dropdown = ({ label, data, onSelect, selectedItem }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const handleClickOutside = useCallback((event) => {
    if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
      setIsOpen(false);
    }
  }, []);

  useEffect(() => {
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [handleClickOutside]);

  const handleSelect = useCallback((item) => {
    onSelect(item);
    setIsOpen(false);
  }, [onSelect]);

  const toggleDropdown = () => setIsOpen(!isOpen);

  return (
    <div className="dropdown-wrapper" ref={dropdownRef}>
      <button onClick={toggleDropdown} className="dropdown-button">
        <span className="dropdown-selected-label">
          {selectedItem ? selectedItem.label : label}
        </span>
        <svg
          className={`dropdown-arrow ${isOpen ? 'rotated' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
        </svg>
      </button>

      {isOpen && (
        <div className="dropdown-list-container">
          {data.map((item) => (
            <div
              key={item.value}
              onClick={() => handleSelect(item)}
              className="dropdown-item"
            >
              {item.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// --- Main Application Component ---
const GolfDropdownApp = () => {
  // State for the selected golf course
  const [selectedCourse, setSelectedCourse] = useState(null);
  // State for the selected tee box
  const [selectedTee, setSelectedTee] = useState(null);

  // Derive the available tees from the selected course
  const availableTees = selectedCourse ? selectedCourse.tees : [];
  
  // The Dropdown component expects a 'label' and 'value'. We map our tee data to that format.
  const teeOptions = availableTees.map(tee => ({
      label: `${tee.tee_name} (${tee.total_distance} yds)`,
      value: tee.tee_name,
      ...tee // a copy of all original tee data
  }));

  // Handler for the first dropdown (Courses)
  const handleCourseSelect = (course) => {
    setSelectedCourse(course);
    setSelectedTee(null); // Reset tee selection when course changes
  };
  
  // Handler for the second dropdown (Tees)
  const handleTeeSelect = (tee) => {
    setSelectedTee(tee);
  };

  return (
    <div className="app-container">
      {/* CSS Styles (no changes needed) */}
      <style>{`
        /* ... all your existing CSS goes here ... */
        body { font-family: 'Inter', sans-serif; margin: 0; background-color: #f5f5f5; }
        .app-container { min-height: 100vh; padding: 32px 16px; display: flex; flex-direction: column; align-items: center; justify-content: flex-start; }
        .card { background-color: #ffffff; padding: 32px; border-radius: 16px; box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05); width: 100%; max-width: 512px; display: flex; flex-direction: column; align-items: center; }
        .selected-display { font-size: 16px; color: #374151; margin-bottom: 24px; text-align: center; width: 100%; line-height: 1.6; }
        .selected-value { font-weight: 700; color: #1f2937; }
        .dropdown-wrapper { position: relative; width: 320px; margin-bottom: 16px; }
        .dropdown-button { display: flex; align-items: center; justify-content: space-between; width: 100%; background-color: #ffffff; border: 1px solid #d1d5db; border-radius: 12px; padding: 12px 16px; font-size: 18px; font-weight: 500; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); transition: background-color 200ms ease-in-out; cursor: pointer; -webkit-appearance: none; -moz-appearance: none; appearance: none; }
        .dropdown-button:hover { background-color: #f9fafb; }
        .dropdown-button:focus { outline: none; box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.5); }
        .dropdown-selected-label { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding-right: 16px; color: #1f2937; }
        .dropdown-arrow { width: 16px; height: 16px; color: #4b5563; transition: transform 200ms ease-in-out; }
        .dropdown-arrow.rotated { transform: rotate(180deg); }
        .dropdown-list-container { position: absolute; z-index: 10; width: 100%; margin-top: 4px; background-color: #ffffff; border: 1px solid #e5e7eb; border-radius: 12px; box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1); max-height: 240px; overflow-y: auto; }
        .dropdown-item { padding: 12px 16px; cursor: pointer; color: #374151; transition: background-color 150ms ease-in-out; }
        .dropdown-item:hover { background-color: #eff6ff; }
        .dropdown-item:first-child { border-top-left-radius: 12px; border-top-right-radius: 12px; }
        .dropdown-item:last-child { border-bottom-left-radius: 12px; border-bottom-right-radius: 12px; }
      `}</style>
      <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet" />
      
      <div className="card">
        <div className="selected-display">
          Selected Course: <span className="selected-value">{selectedCourse ? selectedCourse.label : 'None'}</span>
          <br />
          Selected Tee: <span className="selected-value">{selectedTee ? selectedTee.label : 'None'}</span>
        </div>

        {/* First Dropdown for Courses */}
        <Dropdown
          label="Select a Course"
          data={allPlayableCourses}
          onSelect={handleCourseSelect}
          selectedItem={selectedCourse}
        />

        {/* Second Dropdown for Tees (shows only after a course is selected) */}
        {selectedCourse && (
          <Dropdown
            label="Select Tees"
            data={teeOptions}
            onSelect={handleTeeSelect}
            selectedItem={selectedTee}
          />
        )}
      </div>
    </div>
  );
};

export default GolfDropdownApp;