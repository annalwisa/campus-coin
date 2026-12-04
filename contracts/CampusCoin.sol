// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Burnable} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/// @title CampusCoin
/// @notice Moeda do campus para eventos, biblioteca e premiacoes.
/// @dev ERC-20 profissional (OpenZeppelin) com duas funcoes extras adaptadas ao uso
///      universitario: `award` (mint com teto) e `spend` (burn vinculado a um servico).
contract CampusCoin is ERC20, ERC20Burnable, Ownable {
    /// @notice Teto de emissao: 10 milhoes de CMP.
    uint256 public constant MAX_SUPPLY = 10_000_000 ether;

    /// @notice Supply colocado na tesouraria no deploy: 1 milhao de CMP.
    uint256 public constant INITIAL_SUPPLY = 1_000_000 ether;

    /// @notice Soma de CMP ja premiados para cada carteira.
    mapping(address => uint256) public awardsReceived;

    /// @notice Soma de CMP queimados em servicos do campus por cada carteira.
    mapping(address => uint256) public spentOnCampus;

    /// @notice Emitido quando a administracao premia um aluno.
    event Awarded(address indexed student, uint256 amount, string reason);

    /// @notice Emitido quando um aluno gasta CMP em um servico do campus.
    event CampusSpent(address indexed student, uint256 amount, string service);

    /// @param treasury Carteira da tesouraria. Recebe o supply inicial; nao vira dona so por isso.
    constructor(address treasury) ERC20("CampusCoin", "CMP") Ownable(msg.sender) {
        require(treasury != address(0), "tesouraria invalida");
        _mint(treasury, INITIAL_SUPPLY);
    }

    /// @notice Cunha CMP para um aluno, respeitando o teto. Somente o owner.
    /// @param student Carteira premiada.
    /// @param amount Quantidade em unidades minimas (18 casas).
    /// @param reason Motivo visivel no evento (monitoria, evento, biblioteca).
    function award(address student, uint256 amount, string calldata reason) external onlyOwner {
        require(student != address(0), "aluno invalido");
        require(amount > 0, "quantidade invalida");
        require(bytes(reason).length > 0, "motivo obrigatorio");
        require(amount <= MAX_SUPPLY - totalSupply(), "acima do supply maximo");

        _mint(student, amount);
        awardsReceived[student] += amount;
        emit Awarded(student, amount, reason);
    }

    /// @notice Queima CMP do proprio aluno em troca de um servico do campus.
    /// @param amount Quantidade em unidades minimas (18 casas).
    /// @param service Servico consumido (biblioteca, evento, cantina).
    function spend(uint256 amount, string calldata service) external {
        require(amount > 0, "quantidade invalida");
        require(bytes(service).length > 0, "servico obrigatorio");
        require(balanceOf(msg.sender) >= amount, "saldo insuficiente");

        _burn(msg.sender, amount);
        spentOnCampus[msg.sender] += amount;
        emit CampusSpent(msg.sender, amount, service);
    }
}
