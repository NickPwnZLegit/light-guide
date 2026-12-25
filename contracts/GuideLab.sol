// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// Isolated test funds only. No proxy, owner switch or Mainnet deployment.
contract GuideLab {
    address[5] public accounts;
    mapping(address=>uint256) public credit;
    mapping(bytes32=>bool) public used;
    struct Stake { uint256 value; uint256 end; bool developer; }
    mapping(address=>Stake) public locks;
    struct Quest { address sponsor; uint256 left; uint256 each; uint256 end; }
    mapping(bytes32=>Quest) public quests;
    mapping(bytes32=>mapping(address=>bool)) public rewarded;
    event Paid(bytes32 indexed invoice,address indexed payer,bytes32 service,uint256 amount);
    constructor(address[5] memory recipients) {
        require(block.chainid==8200 || block.chainid==31337);
        for(uint i;i<5;i++) require(recipients[i]!=address(0));
        accounts=recipients;
    }
    function allocate(uint value) private {
        uint[5] memory shares=[uint(40),25,15,15,5];
        uint remaining=value;
        for(uint i=1;i<5;i++){
            uint part=value*shares[i]/100;
            credit[accounts[i]]+=part;
            remaining-=part;
        }
        credit[accounts[0]]+=remaining;
    }
    function pay(bytes32 invoice,bytes32 service) external payable {
        require(!used[invoice] && msg.value>0);
        used[invoice]=true;
        allocate(msg.value);
        emit Paid(invoice,msg.sender,service,msg.value);
    }
    address public immutable reviewer=msg.sender;
    mapping(bytes32=>address payable) public recipients;
    mapping(bytes32=>uint) public expiry;
    event Donation(bytes32 indexed project,address indexed recipient,uint amount);
    function verify(bytes32 project,address payable wallet,uint until) external {
        require(msg.sender==reviewer&&project!=bytes32(0));
        recipients[project]=wallet;
        expiry[project]=until;
    }
    function donate(bytes32 project,address expected) external payable {
        address payable wallet=recipients[project];
        require(wallet!=address(0)&&wallet==expected&&block.timestamp<expiry[project]&&msg.value>0);
        (bool ok,)=wallet.call{value:msg.value}("");
        require(ok);
        emit Donation(project,wallet,msg.value);
    }
    function tip(address recipient) external payable {
        require(recipient!=address(0)&&msg.value>0);
        credit[recipient]+=msg.value;
    }
    function lock(uint term,bool developer) external payable {
        require(term==30||term==90||term==180||term==365);
        require(locks[msg.sender].value==0 && msg.value>0);
        locks[msg.sender]=Stake(msg.value,block.timestamp+term*1 days,developer);
    }
    function unlock() external {
        Stake memory s=locks[msg.sender];
        require(s.value>0&&block.timestamp>=s.end);
        delete locks[msg.sender];
        credit[msg.sender]+=s.value;
    }
    function sponsor(bytes32 key,uint count) external payable {
        require(quests[key].sponsor==address(0)&&count>0&&count<=10000);
        uint fee=msg.value/10;
        uint each=(msg.value-fee)/count;
        require(each>0);
        allocate(fee);
        quests[key]=Quest(msg.sender,msg.value-fee,each,block.timestamp+30 days);
    }
    function reward(bytes32 key,address user) external {
        Quest storage q=quests[key];
        require(q.sponsor==msg.sender&&block.timestamp<q.end&&user!=address(0)&&!rewarded[key][user]);
        rewarded[key][user]=true;
        q.left-=q.each;
        credit[user]+=q.each;
    }
    function reclaim(bytes32 key) external {
        Quest storage q=quests[key];
        require(q.sponsor==msg.sender&&block.timestamp>=q.end);
        credit[msg.sender]+=q.left;
        q.left=0;
    }
    function withdraw() external {
        uint value=credit[msg.sender];
        require(value>0);
        credit[msg.sender]=0;
        (bool ok,)=payable(msg.sender).call{value:value}("");
        require(ok);
    }
}
