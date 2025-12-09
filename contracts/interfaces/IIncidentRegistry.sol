// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IIncidentRegistry {
    struct Incident {
        string incidentId;
        string incidentType;
        string location;
        string rootCause;
        string actionsTaken;
        uint256 confidenceScore;
        uint256 timestamp;
        bytes32 reportHash;
        bool exists;
    }
    
    function recordIncident(
        string memory _incidentId,
        string memory _incidentType,
        string memory _location,
        string memory _rootCause,
        string memory _actionsTaken,
        uint256 _confidenceScore,
        bytes32 _reportHash
    ) external;
    
    function getIncident(string memory _incidentId) external view returns (Incident memory);
    function getAllIncidentIds() external view returns (string[] memory);
    function verifyIncidentHash(string memory _incidentId, bytes32 _hash) external view returns (bool);
}

