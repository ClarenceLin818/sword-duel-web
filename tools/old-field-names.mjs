// What the fields of a fight were called up to version 145, so that same.mjs can compare a copy from before with one from after. It can go once nobody compares with such a copy any more.
export const STATE={
  f:'fighters', t:'phaseTime', now:'fightTime', freeze:'pauseLeft', last:'lastWinner', wins:'roundsWon', again:'wantsRematch', falls:'fallCount',
  lids:'chestTimes', minds:'enemyThoughts', heard:'unheardEvents', lever:'leverTime', through:'enteredPortal', portal:'portalTime',
  hag:'witchFallenTime', shuts:'gateClosingTime', doors:'gateOpeningTime', known:'gateKnown', since:'bossFallenTime', bridge:'bridgeLoweringTime',
  lift:'bridgeRaisingTime', crown:'crowningTime', act:'throneAct', span:'throneActTime', reign:'rulerIndex', heir:'heirIndex',
  fell:'fightDecidedTime', prize:'crownSource', hauls:'draggedPlayers', backs:'playersFaceUp',
};
// Of every fighter, and what had another meaning for a player, a boss and an enemy of a level.
export const FIGHTER={
  round:'goingRound', hunts:'huntedPlayer', onset:'huntingSince', luck:'chanceSeed', ear:'heardTime', gaze:'lookTime', eyes:'lookAngle', known:'knownBodies',
  task:'alertTask', clock:'taskTime', gx:'goalX', gz:'goalZ', best:'closestToGoal', idle:'stuckTime', wx:'detourX', wz:'detourZ',
  bends:'detourCount', left:'placesToSearch', ahead:'searchAngle', heed:'alertedBy', shock:'startledTime', spied:'spottedPlayer', eyed:'watchedAlly',
  dawns:'understandsAt', eyesOn:'watchedPlayer', cut:'pathBlocked', bar:'unreachablePlayer', veers:'nextPlayer', bides:'staysUntil',
  sworn:'committedUntil', peeks:'choosesAgainAt', leg:'patrolPoint', rest:'patrolRestLeft', lx:'lastX', lz:'lastZ', heat0:'recentDamageFrom0',
  heat1:'recentDamageFrom1', heat2:'recentDamageFrom2', heat3:'recentDamageFrom3', rap0:'lastStruckBy0', rap1:'lastStruckBy1', rap2:'lastStruckBy2',
  rap3:'lastStruckBy3', home:'homePlace', tied:'staysOnRoof', mob:'enemyKind', giant:'isBoss', most:'maxHealth', brim:'maxPosture', hot:'enraged',
  run:'pickRepeats', hitN:'lastHitIndex', moves:'nextMoves', wait:'restLeft', goWas:'stepMoved', far:'stepScale', last:'lastString',
  spinAt:'nextSpinAt', leapAt:'nextLeapAt', grabAt:'nextGrabAt', caught:'caughtDistance', gait:'runSpeed', ran:'runDistance', past:'pastPlayer',
  wayAt:'circleUntil', veer:'dashAngle', kn:'knifeThrows', flT:'flaskTime', flX:'flaskX', flA:'flaskAngle', spT:'spearTime', spX:'spearX',
  spA:'spearAngle', spBig:'spearIsCharged', spLead:'spearAimAhead', axeT:'axeTime', axeA:'axeAngle', axeOut:'axeToEdge', axeFlat:'axeFromSide',
  wild:'inFrenzy', lights:'lightsCalled', dented:'hurtDuringLight', spears:'strikeCount', every:'strikeInterval', marks:'strikeSpots',
  beam:'beamLength', beamFall:'beamDrop', toX:'teleportX', toZ:'teleportZ', offT:'rideOffLeft', offA:'rideOffAngle', stopAt:'brakedAt',
  grips:'isHolding', luckless:'grabSeed', ang:'orbitAngle', stride:'strideLength', fell:'lastHitFalls', diveAt:'nextDiveAt', cryAt:'nextCryAt',
  rainAt:'nextRainAt', stormAt:'nextStormAt', streamAt:'nextStreamAt', blinkAt:'nextTeleportAt', rushAt:'nextRushAt', guardAt:'nextGuardAt',
  lightAt:'nextLightAt', spearsAt:'nextSpearsAt', axeAt:'nextAxeThrowAt', ramAt:'nextRamAt', lanceAt:'nextLanceAt', tidesAt:'nextWavesAt',
  flitAt:'nextFlitAt', spY:'spearY', spZ:'spearZ', spFall:'spearDrop', spFar:'spearTargetDistance', spEnd:'spearEndTime', spHow:'spearEnding',
  axeRate:'axeLoopSpeed', flY:'flaskY', flZ:'flaskZ', flV:'flaskSpeed', flUp:'flaskRiseSpeed', flFor:'flaskFlightTime', flEnd:'flaskEndTime',
  flHow:'flaskEnding', took0:'hitIndexTaken0', took1:'hitIndexTaken1', took2:'hitIndexTaken2', took3:'hitIndexTaken3', w:'weapon', t:'stateTime',
  vx:'velocityX', vz:'velocityZ', face:'facing', rootWas:'rootMoved', slide:'slideLeft', heading:'dodgeHeading', keys:'dodgeButtons',
  want:'wantedDodge', wantAt:'wantedDodgeAt', coolAt:'dodgeReadyAt', sprint:'sprinting', asked:'sprintHeld', carry:'brakeLeft',
  carryFor:'brakeDuration', carryV:'brakeSpeed', carryA:'brakeAngle', loose:'freeCamera', aim:'aimAngle', air:'airTime', leap:'jumpSpeed',
  hard:'hardLanding', dive:'diveStart', pull:'diveGravity', due:'diveLandsAt', seeks:'diveTargetUntil', aimed:'diveTargetSet', span:'diveStepsLeft',
  spanV:'diveSpeed', aloft:'overLedges', off:'walkedOff', onward:'holdsDirection', base:'jumpedFromHeight', sink:'groundBelow', skid:'skidTime',
  sunk:'sunkTime', sx:'safeX', sz:'safeZ', landed:'hasHit', stopped:'attackStopped', opening:'mayCharge', held:'attackHeld', heldFor:'attackHeldFor',
  queued:'attackPressedAt', begun:'attackBegan', still:'missTime', combo:'comboCount', extra:'extraStep', extraWas:'extraStepMoved',
  gap:'closestDistance', slip:'missedBecause', clipT:'clipTime', hitFor:'hitDuration', hitGuard:'hitGuardAfter', from:'hitClip', flash:'sinceHit',
  cause:'hurtBy', backed:'struckFromBehind', block:'blockHeld', blockAt:'blockPressedAt', window:'parryWindow', calmAt:'postureHitAt',
  lockUntil:'lockedUntil', guardLock:'guardLockedUntil', lockFor:'lockDuration', riposteTill:'riposteUntil', thrown:'hasThrown',
  quietAt:'lastGuardAt', lift:'throwLift', draw:'drawPower', drawFor:'drawTime', head:'headHit', flyFor:'flyTime', flyA:'flyAngle', flyP:'flyLift',
  flyK:'flyPower', stuck:'stuckIn', stuckY:'stuckHeight', passed:'dodgedBy', pause:'pauseLeft', foe:'lockedOnTo', mark:'sureTarget',
  prey:'lastParried', hitBy:'lastHitBy', struck:'hitFighters', gone:'hasLeft', sip:'drinkTime', thirst:'potPressedAt', asks:'potHeld',
  healed:'hasHealed', trig:'armTime', using:'toolInHand', turned:'turnedTo', point:'toolAngle', fired:'toolFired', spun:'spinCounted',
  itch:'gunPressedAt', spinItch:'spinPressedAt', pulls:'gunHeld', spins:'spinHeld', ready:'gunReadyAt', spinReady:'spinReadyAt', used:'interactHeld', held_:'isPaused',
  boon:'giftWaiting', boonX:'giftX', boonZ:'giftZ', venom:'poisonBar', venomAt:'sinceDose', ill:'poisonLeft', sick:'timesPoisoned',
  takes:'chestTakeTimes', emptied:'chestsEmptied', had:'chestItemsOwned', buys:'levelButtonHeld', force:'damageFactor', fast:'attackSpeedFactor',
  upHealth:'healthPoints', upPosture:'posturePoints', upDamage:'damagePoints', upSpeed:'speedPoints', fallX:'landingX', fallZ:'landingZ',
  fallY:'landingY', top:'onBossIsland', fresh:'justLanded', shot:'cannonTime', low:'crouching', stoops:'crouchHeld', darts:'sprintWasHeld',
  duck:'crouchPressLeft', falls:'fallCount', dealt:'damageToBoss', took:'hitIndexTaken', up:'storey', su:'safeStorey', hop:'climbTime',
  jx:'climbToX', heave:'pushTime', vow:'throneChoice', row:'kneelPlace', hy:'actionFromY', jy:'climbToY', jz:'climbToZ', high:'climbHeight',
  out:'outsideTower',
};
export const PLAYER={
  hx:'actionFromX', hz:'actionFromZ', bx:'cannonFromX', bz:'cannonFromZ',
};
export const BOSS={
  bx:'bodyX', bz:'bodyZ', hx:'heardX', hz:'heardZ',
};
export const ENEMY={
  bx:'bodyX', bz:'bodyZ', hx:'heardX', hz:'heardZ',
};
// These three held several things at once, which have a field each now, so they can't be compared.
export const SPLIT=['way','toss','lead','dodgeDirection','circleSide','throwAngle','nextIsThrow','thrownSpeed','followedAlly','throwAimAhead'];
