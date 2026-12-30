import {bindCarpenterSeatRole} from './carpenter-seat-pins.mjs';
// Frozen Builder modules. All points are local x,z on the original single-level floor.
// The two physical fixtures are listed in workday order. Equipment stays passive.
// Only a mounted, paved and catalog-authorized plot may register a worker.
const originals = [
  {
    canonicalId: 'r3a:carpenter:desert:small:1', building: 'Sand Dried Cabinet Shed',
    sourceVersion: 'ca9f8d7254bc288d80536b71dd27cf7c0327a8f3c9345a018a7c0177968cac81',
    placementContractSha256: '6e1f03cfee3d6d6cfc9cf4cf361fbb34137a2ff170dde0e678bcd75890b691ec',
    dimensions: [23, 27], entrance: [10, 26], counter: [13, 21],
    stations: [[6, 6, 'pack1:007'], [14, 20, 'pack1:007']],
    corners: [[7, 6], [11, 6], [11, 14], [13, 14], [13, 20]],
  },
  {
    canonicalId: 'r3a:carpenter:enchanted-forest:small:1', building: 'Bentbranch Craft Kiosk',
    sourceVersion: '37b141a32794e3e0e51195ba804f31fc94144146d350800188db92d020cfe4c5',
    placementContractSha256: '8bb25d4562f393e9258e98ae429ca81536d627051671c9b299a7b96cfc6226c2',
    dimensions: [22, 28], entrance: [10, 27], counter: [12, 22],
    stations: [[6, 7, 'pack1:007'], [13, 21, 'pack1:007']],
    corners: [[7, 7], [11, 7], [11, 15], [12, 15], [12, 21]],
  },
  {
    canonicalId: 'r3a:carpenter:mountain:small:1', building: 'Mountain Cedar Sawshop',
    sourceVersion: '5c5d374b848849b78ff21c112bbd739ebfd949df57b93131e45d4465da9c383d',
    placementContractSha256: '7a5bde4e689fbd813ae965b1329e270b4d9d168d31654c874bd5e669c60f61dd',
    dimensions: [25, 26], entrance: [11, 25], counter: [15, 20],
    stations: [[6, 6, 'pack1:007'], [16, 19, 'pack1:007']],
    corners: [[7, 6], [12, 6], [12, 14], [15, 14], [15, 19]],
  },
  {
    canonicalId: 'r3a:carpenter:snow:small:1', building: 'Cedar Warming Cabin',
    sourceVersion: '4f25e303d93cdcf02bb254aeb5292e1622e6a7eafbe0a816313a18889c1b10fc',
    placementContractSha256: '2c016d4dbd33d79cdbec750d795ba7e94dedb8ad9711e3b28a0ebc636712d8a3',
    dimensions: [24, 25], entrance: [11, 24], counter: [14, 19],
    stations: [[6, 6, 'pack1:007'], [15, 18, 'pack1:007']],
    corners: [[7, 6], [12, 6], [12, 13], [14, 13], [14, 18]],
  },
  {
    canonicalId: 'r3a:carpenter:temperate:small:1', building: 'Joinery',
    sourceVersion: 'ae8186ffbac8ca4a0e4f80fd2420af93b81bd8d362f97eb37a4e1cde1234a296',
    placementContractSha256: 'cde6ca6104c2a05a1f79fd368979c55b0a483ea97c09d9655a79fb38dcac9396',
    dimensions: [20, 21], entrance: [9, 20], counter: [14, 8],
    stations: [[4, 5, 'pack2:015'], [15, 7, 'pack2:013']],
    corners: [[5, 5], [14, 5], [14, 7]],
  },
  {
    canonicalId: 'r3a:mining-workshop:desert:small:1', building: 'Dune Ore Storehouse',
    sourceVersion: '4298b158dcfe04dbaf3796a79231ec3b28cee40edb761ac1c4a2e9686942696a',
    placementContractSha256: '5fe8ba42a385ff80d5ae3098ac750642810a467e8c5f1528741e291e46b27eed',
    dimensions: [24, 26], entrance: [11, 25], counter: [14, 20],
    stations: [[6, 6, 'pack1:007'], [15, 19, 'pack4:057']],
    corners: [[7, 6], [12, 6], [12, 14], [14, 14], [14, 19]],
  },
  {
    canonicalId: 'r3a:mining-workshop:enchanted-forest:small:1', building: 'Lucent Ore Staging',
    sourceVersion: '167bd46596f1fa747db4ebe9a34149e9dc2f1bd82e28f261e700271c015379d4',
    placementContractSha256: '59da9b7cb053cdb95909528764fda6287077a0ea96cd433ce9aee75679cc3dff',
    dimensions: [23, 30], entrance: [10, 29], counter: [13, 23],
    stations: [[6, 7, 'pack1:007'], [14, 22, 'pack4:057']],
    corners: [[7, 7], [11, 7], [11, 16], [13, 16], [13, 22]],
  },
  {
    canonicalId: 'r3a:mining-workshop:mountain:small:1', building: 'Tunnelmouth Equipment Store',
    sourceVersion: '359bbbd504aac81a8c614fa60e139bf206cc433a886fd2855be75cfc15bc8667',
    placementContractSha256: '240275cbbe5ae41bd57dac0aa588b1f52ef4f500a304088b13188e658e3eb58a',
    dimensions: [26, 27], entrance: [12, 26], counter: [16, 21],
    stations: [[6, 6, 'pack1:007'], [17, 20, 'pack4:057']],
    corners: [[7, 6], [13, 6], [13, 14], [16, 14], [16, 20]],
  },
  {
    canonicalId: 'r3a:mining-workshop:snow:small:1', building: 'Snow Ore Measuring Hut',
    sourceVersion: '03577bee556320685e32b81b5b43c14f1c3d6461fe2e38f977218d117ef7f272',
    placementContractSha256: '346029022ec7bb920a4d72bc1d0f2b3cc17c2be5597ae62816ab5baa0945748e',
    dimensions: [25, 28], entrance: [11, 27], counter: [15, 22],
    stations: [[6, 7, 'pack1:007'], [16, 21, 'pack4:057']],
    corners: [[7, 7], [12, 7], [12, 15], [15, 15], [15, 21]],
  },
  {
    canonicalId: 'r3a:mining-workshop:temperate:small:1', building: 'Ore Handling',
    sourceVersion: 'aaf6b617ec764df583b5822410d2f1a72c87d749e8ba489106002b5d88a9bdba',
    placementContractSha256: '87536485df2bfcc9d51a2cac81f97c95fdf76f55c8aed19aaec06e9e9f48e5b8',
    dimensions: [21, 24], entrance: [9, 23], counter: [16, 15],
    stations: [[15, 6, 'pack1:002'], [17, 14, 'pack4:057']],
    corners: [[14, 6], [10, 6], [10, 11], [16, 11], [16, 14]],
  },
  {
    canonicalId: 'r3a:carpenter:desert:small:2', building: 'Shade Pergola Cabinetry',
    sourceVersion: '27aef52288be6179cfd3d4153214b397067c941f56d1e3df816cb3e8729f67dc',
    placementContractSha256: '4a4eb38c003fea4ecf0fc9ae5f9ce3d54fda1e040fb02a0090ac7b2cece052be',
    dimensions: [29, 31], entrance: [13, 30], counter: [6, 24],
    stations: [[24, 26, 'pack4:057'], [5, 23, 'pack2:013']],
    corners: [[23, 26], [5, 26], [5, 24]],
  },
  {
    canonicalId: 'r3a:carpenter:enchanted-forest:small:2', building: 'Bentbranch Woodwright Hall',
    sourceVersion: '7f61a09bf5e5cfbce8b3cedbc7c568ee1c2b66be073fc2f8d9b45c21afa96d1c',
    placementContractSha256: 'fc95d8c76cf382cfed87dce7940391f644e3c875ecccc45cf939414ad4091a15',
    dimensions: [31, 33], entrance: [14, 32], counter: [5, 28],
    stations: [[26, 28, 'pack4:057'], [5, 26, 'pack2:013']],
    corners: [[26, 27], [5, 27]],
  },
  {
    canonicalId: 'r3a:carpenter:mountain:small:2', building: 'Cliff Cedar Sawhouse',
    sourceVersion: 'd6d0f3a43bd1feaba5f0304e54f75c6b63573b5210c1eab6a5ae996d8ce8be57',
    placementContractSha256: '4ee2a58762fe8c1f05f1252b90d54c3a2c36f832ad1f9d51bcfb32315739bcb5',
    dimensions: [32, 34], entrance: [15, 33], counter: [5, 29],
    stations: [[27, 29, 'pack4:057'], [5, 27, 'pack2:013']],
    corners: [[27, 28], [5, 28]],
  },
  {
    canonicalId: 'r3a:mining-workshop:desert:small:2', building: 'Dune Crush Dry Sorting Square',
    sourceVersion: 'c7d19a8010168feec951fdd3055ec459fb2d86e972f11967439c43b20652bf9f',
    placementContractSha256: 'a06ab6bab0a073a6c5325036c5076a6f79df2c0c75ff679a571aa4bc3101db48',
    dimensions: [39, 46], entrance: [18, 43], counter: [23, 37],
    stations: [[7, 26, 'pack4:057'], [24, 36, 'pack1:007']],
    corners: [[8, 26], [22, 26], [22, 34], [23, 34], [23, 36]],
  },
  {
    canonicalId: 'r3a:mining-workshop:mountain:small:2', building: 'Cragface Granite Ore Gallery',
    sourceVersion: '90ceb91f917354a12f496b7857b92f040385b4309e84e1ee21e456959de5d9ae',
    placementContractSha256: 'bd0009e3ebb9daf0bc2cf74c446b59d7f151a7e2760cc68c7f553e3a566b7ace',
    dimensions: [42, 50], entrance: [20, 47], counter: [25, 39],
    stations: [[8, 29, 'pack4:057'], [26, 38, 'pack1:007']],
    corners: [[9, 29], [24, 29], [24, 36], [25, 36], [25, 38]],
  },
  {
    canonicalId: 'r3a:mining-workshop:snow:small:2', building: 'Firpass Frozen Ore Headhouse',
    sourceVersion: '58107fd8bbdf7f9f58cfec4438b38f64e6b414415e6b60903281d2d909a87149',
    placementContractSha256: 'f885eb876af0228b182953cf76a3f24647be7a7195dd47d40bcd1d8c9e94b07d',
    dimensions: [40, 48], entrance: [19, 45], counter: [24, 38],
    stations: [[9, 28, 'pack4:057'], [25, 37, 'pack1:007']],
    corners: [[10, 28], [23, 28], [23, 35], [24, 35], [24, 37]],
  },
  {
    canonicalId: 'r3a:mining-workshop:temperate:small:2', building: 'Brookcut Gravel Switchworks',
    sourceVersion: 'cb02a286214a37bba736b2273190169773473447303598e26b3c788360b562f5',
    placementContractSha256: '8a445e7ed876cfea86b0332bf818c1849d7868d3030fde8caa76ecb9f06bbbdb',
    dimensions: [38, 45], entrance: [18, 42], counter: [23, 36],
    stations: [[8, 25, 'pack4:057'], [24, 35, 'pack1:007']],
    corners: [[8, 26], [22, 26], [22, 33], [23, 33], [23, 35]],
  },
  {
    canonicalId: 'r3a:carpenter:desert:medium:1', building: 'Oasis Timber Market',
    sourceVersion: 'bba7078aca3f279a36dd4c10c56f3ee2ecdf8b66d18e57ed8addac60f75fe1d1',
    placementContractSha256: 'b69add20f511a9a7a437302f7ae8511e55737570791b0fb360f0f6bba406385a',
    dimensions: [30, 29], entrance: [14, 28], counter: [20, 24],
    stations: [[6, 5, 'pack1:007'], [21, 23, 'pack1:007']],
    corners: [[7, 5], [15, 5], [15, 20], [20, 20], [20, 23]],
  },
  {
    canonicalId: 'r3a:carpenter:enchanted-forest:medium:1', building: 'Carpenter',
    sourceVersion: 'a953a9cfa390944a7356b85c21bf5436a5391ad0464af6cd91073a4f4dcc654a',
    placementContractSha256: 'f9ca9b96966d0ebbab1cc0e2698d666d16a08fbd3c7f358c1df2fef6ae673b61',
    dimensions: [27, 25], entrance: [12, 24], counter: [19, 20],
    stations: [[6, 5, 'pack1:007'], [20, 19, 'pack1:010']],
    corners: [[7, 5], [19, 5], [19, 19]],
  },
  {
    canonicalId: 'r3a:carpenter:mountain:medium:1', building: 'Cliff Frame Carpentry',
    sourceVersion: '02482ba53ba177397519c2de6d70e4ee3fe7cdcea3fa7b0f2c78008dcc26d675',
    placementContractSha256: 'df9ad4ba84096380def8f02ee78e9de973998767590a54573f8cc322e79c7db9',
    dimensions: [31, 30], entrance: [14, 29], counter: [21, 25],
    stations: [[6, 6, 'pack1:007'], [22, 24, 'pack1:007']],
    corners: [[7, 6], [15, 6], [15, 21], [21, 21], [21, 24]],
  },
  {
    canonicalId: 'r3a:carpenter:snow:medium:1', building: 'Fir Beam Drying Hall',
    sourceVersion: '33bc4359298eb3b754cab29005e9d97659310d77813e5e9043907f32342fddc5',
    placementContractSha256: 'a6b2cf4d19e6468ab7a4cce3e41017d6ac09d08d0d12f490dc7f6a677ed85887',
    dimensions: [28, 31], entrance: [13, 30], counter: [18, 25],
    stations: [[6, 6, 'pack1:007'], [19, 24, 'pack1:007']],
    corners: [[7, 6], [14, 6], [14, 21], [18, 21], [18, 24]],
  },
  {
    canonicalId: 'r3a:carpenter:temperate:medium:1', building: 'Riverbend Joinery Hall',
    sourceVersion: 'e37dc170892a89e85a99e757a5eed136323aac2c8fda610d1eeac74aedeb8878',
    placementContractSha256: '2d3fd575db5fa75d85dc953ff3d2d02cf1ed201795896f848392421c61ff691c',
    dimensions: [27, 28], entrance: [12, 27], counter: [17, 23],
    stations: [[6, 5, 'pack1:007'], [18, 22, 'pack1:007']],
    corners: [[7, 5], [13, 5], [13, 19], [17, 19], [17, 22]],
  },
  {
    canonicalId: 'r3a:mining-workshop:desert:medium:1', building: 'Arid Mineral Sorting',
    sourceVersion: '355e158b945d7bec2d89d213999f3ad3f98d0b8726d123525fb352f7cf30de98',
    placementContractSha256: 'fc7e98dff724f453324ae2530870e3d0d44385c2abec70158232de02c7d41402',
    dimensions: [29, 31], entrance: [13, 30], counter: [19, 25],
    stations: [[6, 6, 'pack1:007'], [20, 24, 'pack4:057']],
    corners: [[7, 6], [14, 6], [14, 21], [19, 21], [19, 24]],
  },
  {
    canonicalId: 'r3a:mining-workshop:enchanted-forest:medium:1', building: 'Aether Mineral Wash Hall',
    sourceVersion: 'de2397fc6e0ce2aba0a90d94f191a1905d19fd5d6238fc9404668d24c0dcc221',
    placementContractSha256: 'ff3a9170cc77a611a4e8c2e65f32786565dd97c1fe54f9cdcfaf584e071575b6',
    dimensions: [32, 29], entrance: [15, 28], counter: [22, 24],
    stations: [[6, 5, 'pack1:007'], [23, 23, 'pack4:057']],
    corners: [[7, 5], [16, 5], [16, 20], [22, 20], [22, 23]],
  },
  {
    canonicalId: 'r3a:mining-workshop:mountain:medium:1', building: 'Cliff Ore Ramp Station',
    sourceVersion: '497b3aec04d9c4c0963591c23fca0baafa1e48feb16aab96809ea46491e5b12c',
    placementContractSha256: 'b91dd26cbe75740328f0840e73437c6c0b80ce9868041a82326c32ff257ace05',
    dimensions: [33, 32], entrance: [15, 31], counter: [23, 26],
    stations: [[6, 6, 'pack1:007'], [24, 25, 'pack4:057']],
    corners: [[7, 6], [16, 6], [16, 22], [23, 22], [23, 25]],
  },
  {
    canonicalId: 'r3a:mining-workshop:snow:medium:1', building: 'Mining Workshop',
    sourceVersion: '710d12b7a5cd0fd782cce6d5c82705b1ec76f1ed03b1606717fccc5edc54e347',
    placementContractSha256: 'a155497e89ea81f926de4e4b14a12d7e6a97bc655b807d029a275bb39f2374ed',
    dimensions: [28, 29], entrance: [13, 28], counter: [20, 24],
    stations: [[6, 5, 'pack1:007'], [21, 23, 'pack4:057']],
    corners: [[7, 5], [14, 5], [14, 15], [20, 15], [20, 23]],
  },
  {
    canonicalId: 'r3a:mining-workshop:temperate:medium:1', building: 'River Ore Sorting House',
    sourceVersion: '21906ae45e544456195fd812077e247d2adbee12211a587d7f8bb634529a2577',
    placementContractSha256: '7d2d0607c776ed9fe7117157205336c8934c4500767acadd78bb8b0c7cab8af2',
    dimensions: [27, 29], entrance: [12, 28], counter: [17, 24],
    stations: [[6, 5, 'pack1:007'], [18, 23, 'pack4:057']],
    corners: [[7, 5], [13, 5], [13, 20], [17, 20], [17, 23]],
  },
  {
    canonicalId: 'r3a:carpenter:desert:large:1', building: 'Carpenter',
    sourceVersion: '3f7a84d56fe2d6f1ef0bdae649adf904007a65d9dbd398435b7cf5cd5e69733a',
    placementContractSha256: 'af47e730cf9fffc1f0dc60d64a61ae695b6132c698b1e17378e0a3f8f918e346',
    dimensions: [30, 33], entrance: [14, 32], counter: [22, 28],
    stations: [[6, 5, 'pack1:007'], [23, 27, 'pack1:010']],
    corners: [[7, 5], [22, 5], [22, 27]],
  },
  {
    canonicalId: 'r3a:carpenter:desert:large:2', building: 'Dune Frame Drying Colonnade',
    sourceVersion: 'd9db200565556d2165ccf6a98f7e327e5da1158b7289b215afd0a2e9a2324c8d',
    placementContractSha256: '868ebc8506fc11970e80309ab3b45e550bcdff8d95dccbb280bbc01a0ae874dd',
    dimensions: [45, 46], entrance: [21, 45], counter: [6, 39],
    stations: [[40, 41, 'pack4:057'], [5, 38, 'pack2:013']],
    corners: [[39, 41], [5, 41], [5, 39]],
  },
  {
    canonicalId: 'r3a:carpenter:enchanted-forest:large:1', building: 'Canopy Joiners Compound',
    sourceVersion: 'd65200580a419868ef46ccf2a1a46e5ecebc1657dccfaa56912648bbf573a03c',
    placementContractSha256: '2900899440d5c4a14423ab3f345a2d9ce25450d2a77aa8bd1756721a0feac00d',
    dimensions: [36, 34], entrance: [17, 33], counter: [26, 29],
    stations: [[6, 5, 'pack1:007'], [27, 28, 'pack1:007']],
    corners: [[7, 5], [18, 5], [18, 26], [26, 26], [26, 28]],
  },
  {
    canonicalId: 'r3a:carpenter:mountain:large:1', building: 'Carpenter',
    sourceVersion: '28d3797cdf4545981cd815dde2583183a7d8b6ec443c033940ba657a24652d9b',
    placementContractSha256: 'e8161d798085444a9368df09beddb4958eff484277f329d12db33ad87e0bb93b',
    dimensions: [33, 31], entrance: [15, 30], counter: [25, 26],
    stations: [[6, 5, 'pack1:007'], [26, 25, 'pack1:010']],
    corners: [[7, 5], [25, 5], [25, 25]],
  },
  {
    canonicalId: 'r3a:carpenter:mountain:medium:2', building: 'Ridgecraft Purlin Works',
    sourceVersion: '285c6a75ce2904ec5f8a6a994915325ea6f69839356a91c99cb86f66e3b93db2',
    placementContractSha256: 'e853d6d44045fa1cabc66f87463e93b35c04132aa1ccd4d4f36562cbaf269d5f',
    dimensions: [39, 42], entrance: [18, 41], counter: [5, 37],
    stations: [[34, 37, 'pack4:057'], [5, 35, 'pack2:013']],
    corners: [[34, 36], [5, 36]],
  },
  {
    canonicalId: 'r3a:carpenter:snow:large:1', building: 'Winter Lumber Complex',
    sourceVersion: '38e0c46ff170bc53dd14cc11ef6fb9f7ce8004a10ed25acdd2555552eef80a46',
    placementContractSha256: 'c8b0b5f278854b7185f693cf76330beef24605749b0a0734b15682e844998a92',
    dimensions: [35, 35], entrance: [16, 34], counter: [25, 30],
    stations: [[6, 5, 'pack1:007'], [26, 29, 'pack1:007']],
    corners: [[7, 5], [17, 5], [17, 27], [25, 27], [25, 29]],
  },
  {
    canonicalId: 'r3a:carpenter:snow:medium:2', building: 'Winter Cedar Framehall',
    sourceVersion: 'bd68e17e3515d1bbb1ff3a2dd2edfadcdcdbaf2b0a3cc35b42509d7e58cd1677',
    placementContractSha256: '9d00dcaa9c095aea1a86637ebe13eaf1cf1dde925a234b81a08c8d2706b3c171',
    dimensions: [37, 40], entrance: [17, 39], counter: [5, 35],
    stations: [[32, 34, 'pack4:057'], [5, 33, 'pack2:013']],
    corners: [[31, 34], [5, 34]],
  },
  {
    canonicalId: 'r3a:carpenter:temperate:large:1', building: 'Guild Framing Yard',
    sourceVersion: '85d751edbc5a7060ee58b817e6634571c8557bd36a190ec25df835bf79cef39f',
    placementContractSha256: '4b57885eecff5ae3e1a38add94751c6c23033645deb37ed60ba71dc6c219b125',
    dimensions: [34, 32], entrance: [16, 31], counter: [24, 27],
    stations: [[6, 5, 'pack1:007'], [25, 26, 'pack1:007']],
    corners: [[7, 5], [17, 5], [17, 25], [24, 25], [24, 26]],
  },
  {
    canonicalId: 'r3a:carpenter:temperate:large:2', building: 'Timberyard Five Aisle Workhouse',
    sourceVersion: 'f5d081cf28b070e65c3532c5a706490a893946d3ac5c0c4efc654aab90d91df8',
    placementContractSha256: 'b086395266f3374075ec52412e5fc040161a0f567493ce4e7183e442d2675957',
    dimensions: [44, 44], entrance: [21, 43], counter: [6, 37],
    stations: [[39, 39, 'pack4:057'], [5, 36, 'pack2:013']],
    corners: [[38, 39], [5, 39], [5, 37]],
  },
  {
    canonicalId: 'r3a:mining-workshop:desert:large:1', building: 'Desert Crusher Yard Shell',
    sourceVersion: 'e67ee83b884b5de9f8471cf40ba854599ec846ff4cbbb72443fe9636686b6efb',
    placementContractSha256: '9af71bd5e42daf5704cb11156275f57ccfb5f430557bd3b36e7d8a3702c1bbce',
    dimensions: [38, 37], entrance: [18, 36], counter: [28, 31],
    stations: [[6, 6, 'pack1:007'], [29, 30, 'pack4:057']],
    corners: [[7, 6], [19, 6], [19, 28], [28, 28], [28, 30]],
  },
  {
    canonicalId: 'r3a:mining-workshop:desert:medium:2', building: 'Sunquay Amber Ore Transfer',
    sourceVersion: 'bbd9dba9e5a183288e524e30bba339c2d50d8e0cf4b41f673ae56640b3285588',
    placementContractSha256: 'dc0e6a724526a7921834b2cde510374dfe4c3ee272b645af9beb0fb2aa9ad518',
    dimensions: [46, 54], entrance: [22, 51], counter: [27, 42],
    stations: [[11, 30, 'pack4:057'], [28, 41, 'pack1:007']],
    corners: [[12, 30], [26, 30], [26, 39], [27, 39], [27, 41]],
  },
  {
    canonicalId: 'r3a:mining-workshop:enchanted-forest:large:2', building: 'Rootglass Radial Shaft Transfer',
    sourceVersion: '29690ad3992ef3423cbcae41b6b4edf36dd0879aa10ae11b46ca12c43d9bfc6e',
    placementContractSha256: '3ee83ffc02fe4d19fe4fc5f5c69a6afb3ffbf2997dabefe57438ce5be481d8e4',
    dimensions: [57, 65], entrance: [27, 62], counter: [32, 50],
    stations: [[12, 36, 'pack4:057'], [33, 49, 'pack1:007']],
    corners: [[12, 37], [31, 37], [31, 47], [32, 47], [32, 49]],
  },
  {
    canonicalId: 'r3a:mining-workshop:enchanted-forest:medium:2', building: 'Moonshale Cold Splinterworks',
    sourceVersion: '39fdc16d67ababdf8eb9a3f41a4c0a733157d0f3155e591feb6166eaec917bf4',
    placementContractSha256: 'ef17f09859f70e3b13f1458fa155e941dc178bf66bb444f69cc48af7d18f2f12',
    dimensions: [48, 56], entrance: [23, 53], counter: [28, 43],
    stations: [[11, 32, 'pack4:057'], [29, 42, 'pack1:007']],
    corners: [[12, 32], [27, 32], [27, 40], [28, 40], [28, 42]],
  },
  {
    canonicalId: 'r3a:mining-workshop:mountain:large:1', building: 'Mining Workshop',
    sourceVersion: '331dcde8031c709536d949af07711ca09c6da65fc2a4877ab65241248148cfd0',
    placementContractSha256: 'bc81c9ea674e7e390aeec7b34cd4c98605c8fbbb901e0e3629c1e417ecf84a04',
    dimensions: [34, 37], entrance: [16, 36], counter: [26, 32],
    stations: [[6, 5, 'pack1:007'], [27, 31, 'pack4:057']],
    corners: [[7, 5], [17, 5], [17, 19], [26, 19], [26, 31]],
  },
  {
    canonicalId: 'r3a:mining-workshop:mountain:large:2', building: 'Skyquarry Crosscut Transferworks',
    sourceVersion: 'de4e47fcbb6149b979805ab5913a5d0b7bf0cafa357d3106e926e5f3c035ae84',
    placementContractSha256: 'b2708e128c9522e3d9218ada5815487fdd9003d85c2de8a6b58679c6b4400995',
    dimensions: [58, 66], entrance: [28, 63], counter: [33, 51],
    stations: [[12, 37, 'pack4:057'], [34, 50, 'pack1:007']],
    corners: [[13, 37], [32, 37], [32, 48], [33, 48], [33, 50]],
  },
  {
    canonicalId: 'r3a:mining-workshop:mountain:medium:2', building: 'Highspur Pithead Ore Weighhouse',
    sourceVersion: 'aa81e45880e72e63604c5ea4796b1dea2e3287365f7aa7a8dc6781543c3c0cda',
    placementContractSha256: '9730ba6b399bbdbb85763ad43a9f8d6cacee604beaf19d09e53f866057a2001a',
    dimensions: [49, 57], entrance: [23, 54], counter: [28, 44],
    stations: [[9, 32, 'pack4:057'], [29, 43, 'pack1:007']],
    corners: [[9, 33], [27, 33], [27, 41], [28, 41], [28, 43]],
  },
  {
    canonicalId: 'r3a:mining-workshop:snow:large:1', building: 'Icepass Transfer Barracks',
    sourceVersion: 'c34f0284758bfc9792b17dfd545e000ccc3661bfc98ab5fd2d3ff83b303d4fac',
    placementContractSha256: 'c93097885d8215aac9961681c6ae5ba9e0dc381762987963894f690832c49449',
    dimensions: [37, 39], entrance: [17, 38], counter: [27, 33],
    stations: [[6, 6, 'pack1:007'], [28, 32, 'pack4:057']],
    corners: [[7, 6], [18, 6], [18, 30], [27, 30], [27, 32]],
  },
  {
    canonicalId: 'r3a:mining-workshop:snow:large:2', building: 'Frostgate Seven Pier Mineral Yard',
    sourceVersion: '7e8c41d0d16c3022b0b06e543763a59c24512d65d60d66a9de0a270ed0f8af1f',
    placementContractSha256: '028e2089eb12a2d161be470c6d061690da4874cc1cd1db71b9405e6f55a1d911',
    dimensions: [56, 64], entrance: [27, 61], counter: [32, 50],
    stations: [[12, 35, 'pack4:057'], [33, 49, 'pack1:007']],
    corners: [[13, 35], [31, 35], [31, 47], [32, 47], [32, 49]],
  },
  {
    canonicalId: 'r3a:mining-workshop:temperate:large:1', building: 'Ore Cart Transshipment',
    sourceVersion: '019cb5333a0b13cac5deb9726946cafb6db5eefe28b58c22dbdee95243956acd',
    placementContractSha256: '6c4b3cb17ccc459d75e5fba77ebd1f9322ec755a41cd80db92c4e47bb349de6f',
    dimensions: [36, 34], entrance: [17, 33], counter: [26, 29],
    stations: [[6, 5, 'pack1:007'], [27, 28, 'pack4:057']],
    corners: [[7, 5], [18, 5], [18, 26], [26, 26], [26, 28]],
  },
  {
    canonicalId: 'r3a:mining-workshop:temperate:large:2', building: 'Lowvale Great Cold Washworks',
    sourceVersion: '74f21a56f319197fb1f7f5ca923aeeced1ec89e1c9b75a2fb93bd18e9e43e147',
    placementContractSha256: 'e5ea8e080206c7825cf08d7fae9b2174c780de99631f49d0de323dbc6008a07e',
    dimensions: [54, 62], entrance: [26, 59], counter: [31, 48],
    stations: [[12, 33, 'pack4:057'], [32, 47, 'pack1:007']],
    corners: [[13, 33], [30, 33], [30, 45], [31, 45], [31, 47]],
  },
  {
    canonicalId: 'r3a:mining-workshop:temperate:medium:2', building: 'Riverbend Three Ore Tram House',
    sourceVersion: 'bb5d2dc8492a0754f2cf5ff767e33e95c51697871a211c585bdfe0133d45e926',
    placementContractSha256: '813ae65b06a6717e6427f476ba6452a4c380d964dc0fe4faf90ad23381b53cb8',
    dimensions: [45, 53], entrance: [21, 50], counter: [26, 41],
    stations: [[9, 29, 'pack4:057'], [27, 40, 'pack1:007']],
    corners: [[10, 29], [25, 29], [25, 38], [26, 38], [26, 40]],
  },
  {
    canonicalId: 'r3:carpenter:desert:medium:4', producerId: 'r3a:carpenter:desert:medium:4', building: 'Carpenter',
    sourceVersion: '896f676ad05ede9e819a391bad8967c8c77aeebc5b446b5e31fda9493be89430',
    placementContractSha256: '78a7ef0e7682b0d1bb5a3a5705084e63933e4604a2f2dae40d39b343c645e1cc',
    dimensions: [42, 44], entrance: [20, 41], counter: [35, 15],
    stations: [[4, 15, 'pack4:057'], [36, 14, 'pack2:013']],
    corners: [[5, 15], [11, 15], [11, 21], [34, 21], [34, 17], [36, 17], [36, 15]],
  },
  {
    canonicalId: 'r3:carpenter:enchanted-forest:large:5', producerId: 'r3a:carpenter:enchanted-forest:large:5', building: 'Carpenter',
    sourceVersion: '53668d483201d175a875b37bb489c5a6f70433ad9878571e909deed00e51a609',
    placementContractSha256: '20f713b4001f8e5fea80b1fda46033384406cbc5f8a4fbc9d147962cd6957ab5',
    dimensions: [61, 66], entrance: [29, 63], counter: [35, 25],
    stations: [[9, 35, 'pack4:057'], [36, 24, 'pack2:013']],
    corners: [[9, 36], [33, 36], [33, 35], [36, 35], [36, 25]],
  },
  {
    canonicalId: 'r3:carpenter:enchanted-forest:medium:2', producerId: 'r3a:carpenter:enchanted-forest:medium:2', building: 'Moonbough Joinery Bowers',
    sourceVersion: '6a18da11b94db9fe594f4ba8ee56322d99b6770c386761dd847da8de8df0fc83',
    placementContractSha256: '585781b818e204cc106c1d04d911e2435cf0a50fdd1f3480502158431671f2f0',
    dimensions: [38, 41], entrance: [18, 40], counter: [6, 35],
    stations: [[33, 36, 'pack4:057'], [5, 34, 'pack2:013']],
    corners: [[32, 36], [5, 36], [5, 35]],
  },
  {
    canonicalId: 'r3:carpenter:mountain:large:4', producerId: 'r3a:carpenter:mountain:large:4', building: 'Carpenter',
    sourceVersion: 'cefe1eb32a06d52ec3a6c8cfdab4a23307fe5488a0044060f06696fe2957f577',
    placementContractSha256: 'dbe9a2459e8721cb3bc424df3975a27e95e7c7294f22af8386bc61016f91f951',
    dimensions: [53, 55], entrance: [25, 52], counter: [41, 18],
    stations: [[4, 18, 'pack4:057'], [42, 17, 'pack2:013']],
    corners: [[5, 18], [10, 18], [10, 24], [40, 24], [40, 23], [42, 23], [42, 18]],
  },
  {
    canonicalId: 'r3:carpenter:snow:large:2', producerId: 'r3a:carpenter:snow:large:2', building: 'Snowline Log Seasoning Barns',
    sourceVersion: '741bd948e92e88966e4916c9b6395baad968d20a946e7a837f9e2884ddc80e74',
    placementContractSha256: 'dd470218009326708571a88cea12d640498bfe3070bde15dca94fe4b24d53fc3',
    dimensions: [46, 47], entrance: [22, 46], counter: [6, 40],
    stations: [[41, 42, 'pack4:057'], [5, 39, 'pack2:013']],
    corners: [[40, 42], [5, 42], [5, 40]],
  },
  {
    canonicalId: 'r3:carpenter:snow:small:4', producerId: 'r3a:carpenter:snow:small:4', building: 'Carpenter',
    sourceVersion: '543f3c64ed451b2743b75e001d4029558a6110e77f960b4ba846a82bcb969acc',
    placementContractSha256: '8f1c0f21df02c342b62fd67e99d7ea98df08a8503c3dd98b8c571ac1be6e7c88',
    dimensions: [36, 38], entrance: [17, 35], counter: [31, 13],
    stations: [[5, 15, 'pack4:057'], [30, 14, 'pack2:013']],
    corners: [[5, 16], [9, 16], [9, 18], [28, 18], [28, 13], [30, 13]],
  },
  {
    canonicalId: 'r3:carpenter:temperate:medium:5', producerId: 'r3a:carpenter:temperate:medium:5', building: 'Carpenter',
    sourceVersion: '97ceba4b757800ad078bc49fd3f8b736f427aea506e57c14dc564a2d99f7cf51',
    placementContractSha256: '47329024dd5f5e0ca10501be55aafbc3ef93160d5fac101b3b6a9f89860f3785',
    dimensions: [49, 55], entrance: [23, 52], counter: [29, 20],
    stations: [[7, 28, 'pack4:057'], [30, 19, 'pack2:013']],
    corners: [[7, 29], [26, 29], [26, 28], [27, 28], [27, 27], [30, 27], [30, 20]],
  },
  {
    canonicalId: 'r3:carpenter:temperate:small:2', producerId: 'r3a:carpenter:temperate:small:2', building: 'Riverside Framing Lodge',
    sourceVersion: '4bffebab6a655fbd537f8d1de0180a2b48f4d7398be17df448fc2ccf48b20e88',
    placementContractSha256: 'c8a0be15ac9f91f3f0e8a8bf08c419d6769612972b353e9eb8155f7c2ff12afb',
    dimensions: [28, 30], entrance: [13, 29], counter: [6, 22],
    stations: [[23, 24, 'pack4:057'], [5, 21, 'pack2:013']],
    corners: [[22, 24], [5, 24], [5, 22]],
  },
  {
    canonicalId: 'r3:mining-workshop:desert:large:3', producerId: 'r3a:mining-workshop:desert:large:3', building: 'Mining Workshop',
    sourceVersion: '7bae41ce0153e5280a78f851cbd34c9ed4020cea47d6642b9cdeae9e630dd1cc',
    placementContractSha256: 'a15ce1d25e14236e041857200f372c6ef89e4a58a5acbc2b1246ca723db02554',
    dimensions: [59, 66], entrance: [28, 63], counter: [33, 16],
    stations: [[9, 15, 'pack4:057'], [34, 15, 'pack1:007']],
    corners: [[9, 14], [33, 14], [33, 15]],
  },
  {
    canonicalId: 'r3:mining-workshop:enchanted-forest:large:1', producerId: 'r3a:mining-workshop:enchanted-forest:large:1', building: 'Mining Workshop',
    sourceVersion: '3f39e60b659df137f5b097c3eafd27612fd8c4a252901579ac5c084fccdc2660',
    placementContractSha256: 'f4398e8046e83efcaa03f7832d0a4e78dede5f94c9967cb2db60cf29e394cfbf',
    dimensions: [36, 33], entrance: [17, 32], counter: [28, 28],
    stations: [[6, 5, 'pack1:007'], [29, 27, 'pack4:057']],
    corners: [[7, 5], [18, 5], [18, 18], [28, 18], [28, 27]],
  },
  {
    canonicalId: 'r3:mining-workshop:enchanted-forest:small:3', producerId: 'r3a:mining-workshop:enchanted-forest:small:3', building: 'Mining Workshop',
    sourceVersion: 'cd5330bb1e9884c0fc0885c4bfb1f4ab8304516f664cf2a93426163d71ef0567',
    placementContractSha256: 'd2c8f725a66583acac00c56194b4ad5b96c76175d0120a859881af5b06c49f97',
    dimensions: [47, 53], entrance: [22, 50], counter: [28, 15],
    stations: [[9, 13, 'pack4:057'], [28, 13, 'pack1:007']],
    corners: [[9, 14], [28, 14]],
  },
  {
    canonicalId: 'r3:mining-workshop:snow:medium:3', producerId: 'r3a:mining-workshop:snow:medium:3', building: 'Mining Workshop',
    sourceVersion: '13078acfb9e63a1126e6bd1ca6ec5ce1f90f92c54d63f125ef78d771374ff46f',
    placementContractSha256: 'ec10a2642e8819735d3212f252d88ddc99e1e980332fd72671bd39e2c43d14e1',
    dimensions: [52, 59], entrance: [25, 56], counter: [33, 13],
    stations: [[9, 14, 'pack4:057'], [32, 14, 'pack1:007']],
    corners: [[9, 13], [32, 13]],
  },
];

const lowerSlab = Object.freeze({ asset: 'pack1:007', variant: 'lower' });
const materials = {
  'pack1:002': { numericId: 10, variant: 'lower' },
  'pack1:007': { numericId: 15, variant: 'lower' },
  'pack1:010': { numericId: 18, variant: 'lower' },
  'pack2:013': { numericId: 59, pack2: true },
  'pack2:015': { numericId: 61, pack2: true },
  'pack4:057': { numericId: 170 },
};

// No diagonal shortcuts. The workplace owner checks every actual leg in both
// directions, the public standing cell and both fixtures, including after edits.
function course(corners, feet) {
  const path = [];
  for (const [x, z] of corners) {
    if (path.length) {
      const [a, , b] = path.at(-1);
      if (a !== x && b !== z) throw Error('Non-axial workshop course');
      for (let i = 1; i < Math.abs(a - x) + Math.abs(b - z); i++)
        path.push([a + i * Math.sign(x - a), feet, b + i * Math.sign(z - b)]);
    }
    path.push([x, feet, z]);
  }
  return path;
}

function bind({ canonicalId, producerId, sourceVersion, placementContractSha256, building, dimensions, entrance, counter, stations, corners }) {
  const [, occupation, biome, size] = canonicalId.split(':'), key = canonicalId.replaceAll(':', '-');
  const wood = occupation === 'carpenter', feet = wood ? 2 : 1.5;
  const output = wood ? 'splitwood-slats' : 'flint-flakes';
  // Some shops receive visitors at the bench, others at the finished-stock marker.
  const fromStock = ['pack2:015', 'pack4:057'].includes(stations[0][2]);
  const intents = fromStock ? {
    travel: ['carry-material-to-bench', 'return-to-material-stock'],
    rest: ['prepare-' + output, 'collect-material'],
  } : {
    travel: ['carry-' + output, 'return-to-preparation'],
    rest: ['deliver-' + output, 'prepare-' + output],
  };
  return Object.freeze({
    canonicalId, ...(producerId && { producerId }), sourceVersion, placementContractSha256, building, biome, size, classification: size === 'large' ? 'town' : 'village', turns: 0,
    key, occupation, displayName: wood ? 'Carpenter' : 'Mining Workshop', intents, publicShift: 0,
    registryGeneration: 'civ-' + key + '-worker-v1', stockPolicyRevision: 'adventure:ad6:' + key + '-workday-v1',
    extents: { x: dimensions[0], z: dimensions[1] }, gate: [entrance[0], 2, entrance[1]],
    floor: wood ? 59 : lowerSlab, route: course(corners, feet), publicCell: [counter[0], feet, counter[1]],
    fixtures: stations.map(([x, z, asset]) => ({ at: [x, 2, z], asset, orientation: 0, ...materials[asset] })),
  });
}

// Frozen rows remain available for historical receipt review only. New native
// and installed candidates use the separately typed successor binding.
import {bindStockWorkshopRole} from './exact-stock-workshop-lineage.mjs';
import{bindMiningInsetRole}from'./mining-inset-source-lineage.mjs';
export const historicalMaterialWorkshops = Object.freeze(originals.map(bind));
export const materialWorkshops = Object.freeze(historicalMaterialWorkshops.map(r=>bindCarpenterSeatRole(bindMiningInsetRole(bindStockWorkshopRole(r)))));
export const materialWorkshopForPlot = plot => plot?.turns === 0 ? materialWorkshops.find(row =>
  row.canonicalId === plot.canonicalId && row.sourceVersion === plot.sourceVersion) : undefined;

// Some frozen Builder slots have an explicit producer ID distinct from the
// Alpha catalog ID. Only these exact rows may place the unchanged producer bytes.
import { masonAliases } from './stonemason-identities.mjs';
import { armorerReceivers } from './original-armorers.mjs';
// Exact historical #420 producer alias for frozen physical recipe reads only; active materialWorkshops remains successor-only.
const historicalMining420=historicalMaterialWorkshops.find(r=>r.canonicalId==='r3:mining-workshop:desert:large:3'&&r.producerId==='r3a:mining-workshop:desert:large:3'&&r.sourceVersion==='7bae41ce0153e5280a78f851cbd34c9ed4020cea47d6642b9cdeae9e630dd1cc');
if(!historicalMining420)throw Error('Missing exact historical Desert mining producer');
const mapped = [...armorerReceivers.filter(row => row.producerId), ...masonAliases, ...materialWorkshops.filter(row => row.producerId),historicalMining420,...familyForgeCandidates.filter(row=>row.producerId!==row.canonicalId)];
export const workshopForProducer = (producerId, sourceVersion) =>
  mapped.find(row => row.producerId === producerId && row.sourceVersion === sourceVersion);

export function matchesModuleProducer({ canonicalId, sourceVersion }, producerId) {
  const family=mapped.filter(r=>r.canonicalId===canonicalId);
  return family.length ? family.some(r=>r.sourceVersion===sourceVersion&&r.producerId===producerId) :
    canonicalId===producerId&&!mapped.some(r=>r.producerId===canonicalId);
}

import {familyForgeCandidates} from './original-blacksmith-family-candidates.mjs';
