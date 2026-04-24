import { updateEdgeConfidence, initNeo4j, closeNeo4j } from '../services/neo4jService';
import neo4j, { type Driver, type Session } from 'neo4j-driver';

jest.mock('neo4j-driver', () => {
  const mockRun = jest.fn();
  const mockClose = jest.fn();
  const mockSession = jest.fn(() => ({
    run: mockRun,
    close: mockClose
  }));
  const mockVerifyConnectivity = jest.fn();
  const mockDriver = {
    session: mockSession,
    close: mockClose,
    verifyConnectivity: mockVerifyConnectivity
  };
  
  return {
    __esModule: true,
    default: {
      driver: jest.fn(() => mockDriver),
      auth: {
        basic: jest.fn()
      }
    }
  };
});

describe('neo4jService confidence', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    process.env.NEO4J_URI = 'bolt://localhost:7687';
    await initNeo4j();
  });

  afterEach(async () => {
    await closeNeo4j();
  });

  it('should update confidence (confirmed = true)', async () => {
    const neo4jDriver = require('neo4j-driver').default.driver();
    const session = neo4jDriver.session();
    
    await updateEdgeConfidence('A', 'B', 'RELATES_TO', true);
    
    expect(session.run).toHaveBeenCalledTimes(2); // once in initNeo4j, once here
    const runCall = (session.run as jest.Mock).mock.calls[1];
    const cypher = runCall[0];
    const params = runCall[1];
    
    expect(cypher).toContain('SET r.confidence_alpha = coalesce(r.confidence_alpha, 1) + $alphaInc');
    expect(params.alphaInc).toBe(1);
    expect(params.betaInc).toBe(0);
    expect(params.source).toBe('A');
    expect(params.target).toBe('B');
  });

  it('should update confidence (confirmed = false)', async () => {
    const neo4jDriver = require('neo4j-driver').default.driver();
    const session = neo4jDriver.session();
    
    await updateEdgeConfidence('X', 'Y', 'WORKS_WITH', false);
    
    expect(session.run).toHaveBeenCalledTimes(2); // once in initNeo4j, once here
    const runCall = (session.run as jest.Mock).mock.calls[1];
    const params = runCall[1];
    
    expect(params.alphaInc).toBe(0);
    expect(params.betaInc).toBe(1);
  });
});
