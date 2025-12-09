// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title IncidentRegistry
 * @dev Immutable incident record storage on blockchain
 * Records infrastructure incidents with full metadata and verification
 */
contract IncidentRegistry {
    // Access control
    address public owner;
    address public agentAddress;
    
    // Incident structure
    struct Incident {
        string incidentId;
        string incidentType;
        string location;
        string rootCause;
        string actionsTaken;
        uint256 confidenceScore; // 0-10000 (represents 0.00-100.00%)
        uint256 timestamp;
        bytes32 reportHash;
        bool exists;
    }
    
    // Storage
    mapping(string => Incident) public incidents;
    string[] public incidentIds;
    
    // Events
    event IncidentRecorded(
        string indexed incidentId,
        string incidentType,
        string location,
        bytes32 reportHash,
        uint256 timestamp,
        address indexed recordedBy
    );
    
    event AgentAddressUpdated(address indexed oldAgent, address indexed newAgent);
    
    // Modifiers
    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this");
        _;
    }
    
    modifier onlyAgent() {
        require(msg.sender == agentAddress || msg.sender == owner, "Only agent can record incidents");
        _;
    }
    
    // Constructor
    constructor() {
        owner = msg.sender;
        agentAddress = msg.sender; // Initially set to owner
    }
    
    /**
     * @dev Record an incident on the blockchain
     * @param _incidentId Unique incident identifier
     * @param _incidentType Type of incident (overheating, memory, service, battery, network)
     * @param _location Location of incident (rack-1, rack-2, etc.)
     * @param _rootCause Root cause analysis
     * @param _actionsTaken Actions taken to resolve
     * @param _confidenceScore Confidence score (0-10000, where 10000 = 100.00%)
     * @param _reportHash Keccak256 hash of the full report
     */
    function recordIncident(
        string memory _incidentId,
        string memory _incidentType,
        string memory _location,
        string memory _rootCause,
        string memory _actionsTaken,
        uint256 _confidenceScore,
        bytes32 _reportHash
    ) public onlyAgent {
        require(!incidents[_incidentId].exists, "Incident already recorded");
        require(_confidenceScore <= 10000, "Confidence score must be <= 10000");
        
        incidents[_incidentId] = Incident({
            incidentId: _incidentId,
            incidentType: _incidentType,
            location: _location,
            rootCause: _rootCause,
            actionsTaken: _actionsTaken,
            confidenceScore: _confidenceScore,
            timestamp: block.timestamp,
            reportHash: _reportHash,
            exists: true
        });
        
        incidentIds.push(_incidentId);
        
        emit IncidentRecorded(
            _incidentId,
            _incidentType,
            _location,
            _reportHash,
            block.timestamp,
            msg.sender
        );
    }
    
    /**
     * @dev Get incident by ID
     * @param _incidentId Incident identifier
     * @return Incident struct
     */
    function getIncident(string memory _incidentId) public view returns (Incident memory) {
        require(incidents[_incidentId].exists, "Incident does not exist");
        return incidents[_incidentId];
    }
    
    /**
     * @dev Get all incident IDs
     * @return Array of incident IDs
     */
    function getAllIncidentIds() public view returns (string[] memory) {
        return incidentIds;
    }
    
    /**
     * @dev Get total number of incidents
     * @return Count of incidents
     */
    function getIncidentCount() public view returns (uint256) {
        return incidentIds.length;
    }
    
    /**
     * @dev Verify incident report hash
     * @param _incidentId Incident identifier
     * @param _hash Hash to verify
     * @return True if hash matches
     */
    function verifyIncidentHash(string memory _incidentId, bytes32 _hash) public view returns (bool) {
        require(incidents[_incidentId].exists, "Incident does not exist");
        return incidents[_incidentId].reportHash == _hash;
    }
    
    /**
     * @dev Set agent address (only owner)
     * @param _agentAddress New agent address
     */
    function setAgentAddress(address _agentAddress) public onlyOwner {
        address oldAgent = agentAddress;
        agentAddress = _agentAddress;
        emit AgentAddressUpdated(oldAgent, _agentAddress);
    }
    
    /**
     * @dev Transfer ownership (only owner)
     * @param _newOwner New owner address
     */
    function transferOwnership(address _newOwner) public onlyOwner {
        require(_newOwner != address(0), "New owner cannot be zero address");
        owner = _newOwner;
    }
}

