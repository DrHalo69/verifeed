// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title VeriFeedRegistry
/// @notice Anchors proof-of-research bundles onchain.
/// @dev Only the hash of a canonical research bundle is stored onchain.
///      The bundle itself (claim, Exa sources, verdict) lives offchain and
///      anyone can re-hash it and compare against this registry.
contract VeriFeedRegistry {
    enum Verdict {
        Unverified,
        Supported,
        Mixed,
        Refuted
    }

    struct Proof {
        bytes32 bundleHash;
        address submitter;
        uint64 anchoredAt;
        Verdict verdict;
        uint32 supportCount;
        uint32 disputeCount;
        uint256 totalTips;
    }

    Proof[] public proofs;
    mapping(bytes32 => uint256) public proofIdByHash; // 0 = not anchored, else id + 1
    mapping(uint256 => mapping(address => bool)) public hasAttested;

    event ProofAnchored(
        uint256 indexed proofId,
        bytes32 indexed bundleHash,
        address indexed submitter,
        Verdict verdict
    );
    event Attested(uint256 indexed proofId, address indexed attester, bool isSupport);
    event Tipped(uint256 indexed proofId, address indexed tipper, uint256 amount);

    error EmptyHash();
    error AlreadyAnchored(uint256 proofId);
    error UnknownProof(uint256 proofId);
    error AlreadyAttested(uint256 proofId, address attester);
    error ZeroTip();
    error TipFailed();

    /// @notice Anchor a research bundle hash. One anchor per bundle, forever.
    function anchor(bytes32 bundleHash, Verdict verdict) external returns (uint256 proofId) {
        if (bundleHash == bytes32(0)) revert EmptyHash();
        uint256 existing = proofIdByHash[bundleHash];
        if (existing != 0) revert AlreadyAnchored(existing - 1);

        proofId = proofs.length;
        proofs.push(
            Proof({
                bundleHash: bundleHash,
                submitter: msg.sender,
                anchoredAt: uint64(block.timestamp),
                verdict: verdict,
                supportCount: 0,
                disputeCount: 0,
                totalTips: 0
            })
        );
        proofIdByHash[bundleHash] = proofId + 1;
        emit ProofAnchored(proofId, bundleHash, msg.sender, verdict);
    }

    /// @notice Support or dispute an anchored proof. One attestation per address.
    function attest(uint256 proofId, bool isSupport) external {
        if (proofId >= proofs.length) revert UnknownProof(proofId);
        if (hasAttested[proofId][msg.sender]) revert AlreadyAttested(proofId, msg.sender);
        hasAttested[proofId][msg.sender] = true;
        if (isSupport) {
            proofs[proofId].supportCount += 1;
        } else {
            proofs[proofId].disputeCount += 1;
        }
        emit Attested(proofId, msg.sender, isSupport);
    }

    /// @notice Tip the researcher who anchored a proof.
    function tip(uint256 proofId) external payable {
        if (proofId >= proofs.length) revert UnknownProof(proofId);
        if (msg.value == 0) revert ZeroTip();
        proofs[proofId].totalTips += msg.value;
        (bool ok, ) = proofs[proofId].submitter.call{value: msg.value}("");
        if (!ok) revert TipFailed();
        emit Tipped(proofId, msg.sender, msg.value);
    }

    function proofCount() external view returns (uint256) {
        return proofs.length;
    }

    /// @notice Check whether a bundle hash was anchored, and when.
    function verify(bytes32 bundleHash)
        external
        view
        returns (bool anchored, uint256 proofId, address submitter, uint64 anchoredAt, Verdict verdict)
    {
        uint256 stored = proofIdByHash[bundleHash];
        if (stored == 0) return (false, 0, address(0), 0, Verdict.Unverified);
        Proof storage proof = proofs[stored - 1];
        return (true, stored - 1, proof.submitter, proof.anchoredAt, proof.verdict);
    }
}
