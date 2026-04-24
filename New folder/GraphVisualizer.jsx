import React from 'react';
import CytoscapeComponent from 'react-cytoscapejs';

const GraphVisualizer = ({ graphData }) => {
  const elements = [
    ...(graphData?.nodes || []),
    ...(graphData?.edges || [])
  ];

  return (
    <div style={{ border: '1px solid #e5e7eb', borderRadius: '8px', overflow: 'hidden' }}>
      <CytoscapeComponent 
        elements={elements} 
        style={ { width: '100%', height: '400px', backgroundColor: '#f9fafb' } }
        stylesheet={[
          {
            selector: 'node',
            style: {
              'background-color': '#3B82F6',
              'label': 'data(label)',
              'color': '#374151',
              'text-valign': 'center',
              'text-outline-width': 1,
              'text-outline-color': '#ffffff',
              'font-size': '12px'
            }
          },
          {
            selector: 'edge',
            style: {
              'width': 2,
              'line-color': '#9CA3AF',
              'target-arrow-color': '#9CA3AF',
              'target-arrow-shape': 'triangle',
              'curve-style': 'bezier',
              'label': 'data(label)',
              'font-size': '10px',
              'text-rotation': 'autorotate',
              'text-margin-y': -8
            }
          }
        ]}
        layout={{ name: 'cose', directed: true, padding: 30 }}
      />
    </div>
  );
};

export default GraphVisualizer;
