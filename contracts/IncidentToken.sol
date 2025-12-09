// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title IncidentToken
 * @dev ERC20 token for rewarding successful incident resolutions
 * Tracks agent reputation and provides leaderboard functionality
 */
contract IncidentToken is ERC20, Ownable {
    // Agent reputation tracking
    struct AgentReputation {
        uint256 totalIncidents;
        uint256 successfulResolutions;
        uint256 totalRewards;
        uint256 reputationScore; // Calculated from success rate
    }
    
    // Storage
    mapping(address => AgentReputation) public agentReputations;
    address[] public registeredAgents;
    
    // Configuration
    uint256 public rewardPerIncident = 100 * 10**18; // 100 tokens per successful incident
    address public incidentRegistry;
    address public agentAddress;
    
    // Events
    event RewardMinted(
        address indexed agent,
        uint256 amount,
        string indexed incidentId,
        uint256 reputationScore
    );
    
    event ReputationUpdated(
        address indexed agent,
        uint256 reputationScore,
        uint256 totalIncidents
    );
    
    // Modifiers
    modifier onlyAgentOrRegistry() {
        require(
            msg.sender == agentAddress || 
            msg.sender == incidentRegistry || 
            msg.sender == owner(),
            "Not authorized"
        );
        _;
    }
    
    // Constructor
    constructor() ERC20("Incident Resolution Token", "IRT") Ownable(msg.sender) {
        // Initial supply: 0 (all tokens minted as rewards)
    }
    
    /**
     * @dev Mint reward tokens for successful incident resolution
     * @param _agent Agent address receiving reward
     * @param _incidentId Incident identifier
     * @param _confidenceScore Confidence score (0-10000)
     */
    function mintReward(
        address _agent,
        string memory _incidentId,
        uint256 _confidenceScore
    ) public onlyAgentOrRegistry {
        require(_confidenceScore >= 7000, "Confidence score too low for reward"); // >= 70%
        
        // Update reputation
        if (agentReputations[_agent].totalIncidents == 0) {
            registeredAgents.push(_agent);
        }
        
        agentReputations[_agent].totalIncidents++;
        agentReputations[_agent].successfulResolutions++;
        
        // Calculate reward based on confidence
        uint256 baseReward = rewardPerIncident;
        uint256 bonusReward = (baseReward * _confidenceScore) / 10000; // Bonus up to 100% of base
        uint256 totalReward = baseReward + (bonusReward - baseReward) / 2; // Cap at 150% of base
        
        agentReputations[_agent].totalRewards += totalReward;
        
        // Calculate reputation score (success rate * 10000)
        uint256 successRate = (agentReputations[_agent].successfulResolutions * 10000) / 
                             agentReputations[_agent].totalIncidents;
        agentReputations[_agent].reputationScore = successRate;
        
        // Mint tokens
        _mint(_agent, totalReward);
        
        emit RewardMinted(_agent, totalReward, _incidentId, successRate);
        emit ReputationUpdated(_agent, successRate, agentReputations[_agent].totalIncidents);
    }
    
    /**
     * @dev Get agent reputation
     * @param _agent Agent address
     * @return Reputation struct
     */
    function getReputation(address _agent) public view returns (AgentReputation memory) {
        return agentReputations[_agent];
    }
    
    /**
     * @dev Get all registered agents
     * @return Array of agent addresses
     */
    function getAllAgents() public view returns (address[] memory) {
        return registeredAgents;
    }
    
    /**
     * @dev Get leaderboard (top N agents by reputation)
     * @param _topN Number of top agents to return
     * @return Arrays of addresses and reputation scores
     */
    function getLeaderboard(uint256 _topN) public view returns (address[] memory, uint256[] memory) {
        uint256 count = registeredAgents.length < _topN ? registeredAgents.length : _topN;
        address[] memory topAgents = new address[](count);
        uint256[] memory scores = new uint256[](count);
        
        // Simple sorting (for production, use more efficient algorithm)
        address[] memory sortedAgents = new address[](registeredAgents.length);
        uint256[] memory sortedScores = new uint256[](registeredAgents.length);
        
        for (uint256 i = 0; i < registeredAgents.length; i++) {
            sortedAgents[i] = registeredAgents[i];
            sortedScores[i] = agentReputations[registeredAgents[i]].reputationScore;
        }
        
        // Bubble sort (simplified for demo)
        for (uint256 i = 0; i < sortedAgents.length; i++) {
            for (uint256 j = i + 1; j < sortedAgents.length; j++) {
                if (sortedScores[j] > sortedScores[i]) {
                    (sortedAgents[i], sortedAgents[j]) = (sortedAgents[j], sortedAgents[i]);
                    (sortedScores[i], sortedScores[j]) = (sortedScores[j], sortedScores[i]);
                }
            }
        }
        
        for (uint256 i = 0; i < count; i++) {
            topAgents[i] = sortedAgents[i];
            scores[i] = sortedScores[i];
        }
        
        return (topAgents, scores);
    }
    
    /**
     * @dev Set incident registry address
     * @param _registry Registry contract address
     */
    function setIncidentRegistry(address _registry) public onlyOwner {
        incidentRegistry = _registry;
    }
    
    /**
     * @dev Set agent address
     * @param _agent Agent address
     */
    function setAgentAddress(address _agent) public onlyOwner {
        agentAddress = _agent;
    }
    
    /**
     * @dev Set reward per incident
     * @param _reward New reward amount
     */
    function setRewardPerIncident(uint256 _reward) public onlyOwner {
        rewardPerIncident = _reward;
    }
}

