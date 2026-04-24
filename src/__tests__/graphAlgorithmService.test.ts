import { 
  projectGraph, 
  runPageRank, 
  runBetweenness, 
  runLouvain, 
  getAlgorithmResults, 
  GraphAlgorithmError 
} from '../services/graphAlgorithmService';
import type { Session, Result } from 'neo4j-driver';

describe('graphAlgorithmService', () => {
  let mockSession: jest.Mocked<Session>;
  let mockRun: jest.Mock;

  beforeEach(() => {
    mockRun = jest.fn();
    mockSession = {
      run: mockRun
    } as unknown as jest.Mocked<Session>;
  });

  describe('projectGraph', () => {
    it('should run graph exists and project commands', async () => {
      mockRun.mockResolvedValueOnce({ records: [] }); // exists
      mockRun.mockResolvedValueOnce({ records: [] }); // project
      
      await projectGraph(mockSession, 'testGraph');
      
      expect(mockRun).toHaveBeenCalledTimes(2);
      expect(mockRun.mock.calls[0][0]).toContain('CALL gds.graph.exists');
      expect(mockRun.mock.calls[1][0]).toContain('CALL gds.graph.project');
    });

    it('should throw GraphAlgorithmError on failure', async () => {
      mockRun.mockRejectedValue(new Error('Neo4j Error'));
      
      await expect(projectGraph(mockSession, 'testGraph'))
        .rejects
        .toThrow(GraphAlgorithmError);
    });
  });

  describe('runPageRank', () => {
    it('should run pageRank stream', async () => {
      mockRun.mockResolvedValueOnce({ records: [] });
      await runPageRank(mockSession, 'testGraph');
      expect(mockRun).toHaveBeenCalledTimes(1);
      expect(mockRun.mock.calls[0][0]).toContain('CALL gds.pageRank.stream');
    });
  });

  describe('getAlgorithmResults', () => {
    it('should return mapped results', async () => {
      mockRun.mockResolvedValueOnce({
        records: [
          {
            get: (key: string) => {
              const data: Record<string, any> = {
                nodeId: 'node1',
                pagerank_score: 0.85,
                betweenness_score: 1.2,
                community_id: 42
              };
              return data[key];
            }
          }
        ]
      });

      const results = await getAlgorithmResults(mockSession, ['node1']);
      expect(results).toHaveLength(1);
      expect(results[0]).toEqual({
        nodeId: 'node1',
        pagerank_score: 0.85,
        betweenness_score: 1.2,
        community_id: 42
      });
    });
  });
});
