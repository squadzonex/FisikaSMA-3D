import { SimulationModule } from '../types/physics';
import { ProjectileModule } from './01_ProjectileModule';
import { CircularMotionModule } from './02_CircularMotionModule';
import { NewtonLawsModule } from './03_NewtonLawsModule';
import { WorkEnergyModule } from './04_WorkEnergyModule';
import { CollisionModule } from './05_CollisionModule';
import { GravityOrbitModule } from './06_GravityOrbitModule';
import { RollingMotionModule } from './07_RollingMotionModule';
import { EquilibriumTorqueModule } from './08_EquilibriumTorqueModule';
import { FluidMechanicsModule } from './09_FluidMechanicsModule';
import { ThermalExpansionModule } from './10_ThermalExpansionModule';
import { IdealGasModule } from './11_IdealGasModule';
import { HarmonicMotionModule } from './12_HarmonicMotionModule';
import { WaveDopplerModule } from './13_WaveDopplerModule';
import { OpticsModule } from './14_OpticsModule';
import { ElectrostaticsModule } from './15_ElectrostaticsModule';
import { ElectricCircuitModule } from './16_ElectricCircuitModule';
import { MagnetismInductionModule } from './17_MagnetismInductionModule';
import { ModernPhysicsModule } from './18_ModernPhysicsModule';

export function createAllPhysicsModules(): SimulationModule[] {
  return [
    new ProjectileModule(),
    new CircularMotionModule(),
    new NewtonLawsModule(),
    new WorkEnergyModule(),
    new CollisionModule(),
    new GravityOrbitModule(),
    new RollingMotionModule(),
    new EquilibriumTorqueModule(),
    new FluidMechanicsModule(),
    new ThermalExpansionModule(),
    new IdealGasModule(),
    new HarmonicMotionModule(),
    new WaveDopplerModule(),
    new OpticsModule(),
    new ElectrostaticsModule(),
    new ElectricCircuitModule(),
    new MagnetismInductionModule(),
    new ModernPhysicsModule(),
  ];
}
