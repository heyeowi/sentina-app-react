// Equipment pictures. To turn them on:
//  1) copy the Flutter project's assets/images/*.jpg into this project's assets/images/
//  2) remove the "// " in front of each line below
// Until then the app shows a 🧪 icon, so nothing breaks.
const MAP = {
  // 'assets/images/beaker.jpg': require('../../assets/images/beaker.jpg'),
  // 'assets/images/testtube.jpg': require('../../assets/images/testtube.jpg'),
  // 'assets/images/graduatedcylinder.jpg': require('../../assets/images/graduatedcylinder.jpg'),
  // 'assets/images/erlenmeyer.jpg': require('../../assets/images/erlenmeyer.jpg'),
  // 'assets/images/stirringrod.jpg': require('../../assets/images/stirringrod.jpg'),
  // 'assets/images/funnel.jpg': require('../../assets/images/funnel.jpg'),
  // 'assets/images/watchglass.jpg': require('../../assets/images/watchglass.jpg'),
  // 'assets/images/petridish.jpg': require('../../assets/images/petridish.jpg'),
  // 'assets/images/reagentbottle.jpg': require('../../assets/images/reagentbottle.jpg'),
  // 'assets/images/glassdropper.jpg': require('../../assets/images/glassdropper.jpg'),
  // 'assets/images/microscope.jpg': require('../../assets/images/microscope.jpg'),
  // 'assets/images/glasspipette.jpg': require('../../assets/images/glasspipette.jpg'),
  // 'assets/images/thermometer.jpg': require('../../assets/images/thermometer.jpg'),
  // 'assets/images/hemocytometer.jpg': require('../../assets/images/hemocytometer.jpg'),
  // 'assets/images/centrifugetube.jpg': require('../../assets/images/centrifugetube.jpg'),
  // 'assets/images/hdmi_cable.jpeg': require('../../assets/images/hdmi_cable.jpeg'),
  // 'assets/images/vga_cable.jpeg': require('../../assets/images/vga_cable.jpeg'),
  // 'assets/images/lan_cable.jpg': require('../../assets/images/lan_cable.jpg'),
  // 'assets/images/hdmi_vga_adapter.jpg': require('../../assets/images/hdmi_vga_adapter.jpg'),
  // 'assets/images/usbc_hub.jpg': require('../../assets/images/usbc_hub.jpg'),
  // 'assets/images/extension_cord.jpg': require('../../assets/images/extension_cord.jpg'),
  // 'assets/images/crimping_tool.jpg': require('../../assets/images/crimping_tool.jpg'),
  // 'assets/images/lan_tester.jpg': require('../../assets/images/lan_tester.jpg'),
  // 'assets/images/presenter_clicker.jpg': require('../../assets/images/presenter_clicker.jpg'),
  // 'assets/images/laptop_charger.jpeg': require('../../assets/images/laptop_charger.jpeg'),
  // 'assets/images/kitchen_scale.jpeg': require('../../assets/images/kitchen_scale.jpeg'),
  // 'assets/images/measuring_cups.jpg': require('../../assets/images/measuring_cups.jpg'),
  // 'assets/images/mixing_bowl.jpg': require('../../assets/images/mixing_bowl.jpg'),
  // 'assets/images/kitchen_knife.jpg': require('../../assets/images/kitchen_knife.jpg'),
  // 'assets/images/cutting_board.jpg': require('../../assets/images/cutting_board.jpg'),
  // 'assets/images/baking_pan.jpeg': require('../../assets/images/baking_pan.jpeg'),
  // 'assets/images/whisk_spatula.jpg': require('../../assets/images/whisk_spatula.jpg'),
  // 'assets/images/food_thermometer.jpg': require('../../assets/images/food_thermometer.jpg'),
  // 'assets/images/induction_cooker.jpg': require('../../assets/images/induction_cooker.jpg'),
  // 'assets/images/stand_mixer.jpg': require('../../assets/images/stand_mixer.jpg'),
};

export function imageSource(path) {
  return MAP[path] || null;
}
