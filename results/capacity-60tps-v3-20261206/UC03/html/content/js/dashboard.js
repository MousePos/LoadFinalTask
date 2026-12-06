/*
   Licensed to the Apache Software Foundation (ASF) under one or more
   contributor license agreements.  See the NOTICE file distributed with
   this work for additional information regarding copyright ownership.
   The ASF licenses this file to You under the Apache License, Version 2.0
   (the "License"); you may not use this file except in compliance with
   the License.  You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.
*/
var showControllersOnly = false;
var seriesFilter = "";
var filtersOnlySampleSeries = true;

/*
 * Add header in statistics table to group metrics by category
 * format
 *
 */
function summaryTableHeader(header) {
    var newRow = header.insertRow(-1);
    newRow.className = "tablesorter-no-sort";
    var cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 1;
    cell.innerHTML = "Requests";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 3;
    cell.innerHTML = "Executions";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 7;
    cell.innerHTML = "Response Times (ms)";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 1;
    cell.innerHTML = "Throughput";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 2;
    cell.innerHTML = "Network (KB/sec)";
    newRow.appendChild(cell);
}

/*
 * Populates the table identified by id parameter with the specified data and
 * format
 *
 */
function createTable(table, info, formatter, defaultSorts, seriesIndex, headerCreator) {
    var tableRef = table[0];

    // Create header and populate it with data.titles array
    var header = tableRef.createTHead();

    // Call callback is available
    if(headerCreator) {
        headerCreator(header);
    }

    var newRow = header.insertRow(-1);
    for (var index = 0; index < info.titles.length; index++) {
        var cell = document.createElement('th');
        cell.innerHTML = info.titles[index];
        newRow.appendChild(cell);
    }

    var tBody;

    // Create overall body if defined
    if(info.overall){
        tBody = document.createElement('tbody');
        tBody.className = "tablesorter-no-sort";
        tableRef.appendChild(tBody);
        var newRow = tBody.insertRow(-1);
        var data = info.overall.data;
        for(var index=0;index < data.length; index++){
            var cell = newRow.insertCell(-1);
            cell.innerHTML = formatter ? formatter(index, data[index]): data[index];
        }
    }

    // Create regular body
    tBody = document.createElement('tbody');
    tableRef.appendChild(tBody);

    var regexp;
    if(seriesFilter) {
        regexp = new RegExp(seriesFilter, 'i');
    }
    // Populate body with data.items array
    for(var index=0; index < info.items.length; index++){
        var item = info.items[index];
        if((!regexp || filtersOnlySampleSeries && !info.supportsControllersDiscrimination || regexp.test(item.data[seriesIndex]))
                &&
                (!showControllersOnly || !info.supportsControllersDiscrimination || item.isController)){
            if(item.data.length > 0) {
                var newRow = tBody.insertRow(-1);
                for(var col=0; col < item.data.length; col++){
                    var cell = newRow.insertCell(-1);
                    cell.innerHTML = formatter ? formatter(col, item.data[col]) : item.data[col];
                }
            }
        }
    }

    // Add support of columns sort
    table.tablesorter({sortList : defaultSorts});
}

$(document).ready(function() {

    // Customize table sorter default options
    $.extend( $.tablesorter.defaults, {
        theme: 'blue',
        cssInfoBlock: "tablesorter-no-sort",
        widthFixed: true,
        widgets: ['zebra']
    });

    var data = {"OkPercent": 100.0, "KoPercent": 0.0};
    var dataset = [
        {
            "label" : "FAIL",
            "data" : data.KoPercent,
            "color" : "#FF6347"
        },
        {
            "label" : "PASS",
            "data" : data.OkPercent,
            "color" : "#9ACD32"
        }];
    $.plot($("#flot-requests-summary"), dataset, {
        series : {
            pie : {
                show : true,
                radius : 1,
                label : {
                    show : true,
                    radius : 3 / 4,
                    formatter : function(label, series) {
                        return '<div style="font-size:8pt;text-align:center;padding:2px;color:white;">'
                            + label
                            + '<br/>'
                            + Math.round10(series.percent, -2)
                            + '%</div>';
                    },
                    background : {
                        opacity : 0.5,
                        color : '#000'
                    }
                }
            }
        },
        legend : {
            show : true
        }
    });

    // Creates APDEX table
    createTable($("#apdexTable"), {"supportsControllersDiscrimination": true, "overall": {"data": [0.9569925518837226, 500, 1500, "Total"], "isController": false}, "titles": ["Apdex", "T (Toleration threshold)", "F (Frustration threshold)", "Label"], "items": [{"data": [1.0, 500, 1500, "POST /accountservice/accountrest/api/v1/login"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_02_Получение_товара"], "isController": true}, {"data": [0.895026026604974, 500, 1500, "POST /order/api/v1/carts/{userId}/product/{productId}/color/{color}"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_07_Проверка_завершения"], "isController": true}, {"data": [1.0, 500, 1500, "_UC03_05_Очистка_корзины"], "isController": true}, {"data": [1.0, 500, 1500, "CHECK UC03 completion"], "isController": false}, {"data": [0.9997113163972287, 500, 1500, "PACE_before_main_transaction"], "isController": false}, {"data": [0.895026026604974, 500, 1500, "_UC03_03_Добавление_в_корзину"], "isController": true}, {"data": [1.0, 500, 1500, "GET /order/api/v1/carts/{userId}"], "isController": false}, {"data": [1.0, 500, 1500, "DELETE /order/api/v1/carts/{userId}"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_06_Logout"], "isController": true}, {"data": [1.0, 500, 1500, "_UC03_01_Логин"], "isController": true}, {"data": [1.0, 500, 1500, "GET /catalog/api/v1/products/{productId}"], "isController": false}, {"data": [1.0, 500, 1500, "POST /accountservice/accountrest/api/v1/logout"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_04_Проверка_корзины"], "isController": true}, {"data": [0.523094688221709, 500, 1500, "_UC03_Добавление_товара_в_корзину"], "isController": true}]}, function(index, item){
        switch(index){
            case 0:
                item = item.toFixed(3);
                break;
            case 1:
            case 2:
                item = formatDuration(item);
                break;
        }
        return item;
    }, [[0, 0]], 3);

    // Create statistics table
    createTable($("#statisticsTable"), {"supportsControllersDiscrimination": true, "overall": {"data": ["Total", 13841, 0, 0.0, 124.48320208077445, 0, 950, 96.0, 340.0, 421.0, 548.0, 46.111766312857725, 26.637793325978972, 14.262272331274445], "isController": false}, "titles": ["Label", "#Samples", "FAIL", "Error %", "Average", "Min", "Max", "Median", "90th pct", "95th pct", "99th pct", "Transactions/s", "Received", "Sent"], "items": [{"data": ["POST /accountservice/accountrest/api/v1/login", 1732, 0, 0.0, 99.9128175519631, 33, 241, 100.0, 123.0, 131.0, 147.67000000000007, 5.792584020896111, 5.440564533424414, 1.8497802488603794], "isController": false}, {"data": ["_UC03_02_Получение_товара", 1731, 0, 0.0, 156.78509532062404, 38, 316, 153.0, 207.0, 223.0, 251.0400000000002, 5.7914476611718735, 7.595841521643486, 2.1144777513558544], "isController": true}, {"data": ["POST /order/api/v1/carts/{userId}/product/{productId}/color/{color}", 1729, 0, 0.0, 404.95141700404815, 96, 645, 389.0, 541.0, 565.0, 601.0, 5.781506535543391, 3.702213462859923, 2.8956416805575524], "isController": false}, {"data": ["_UC03_07_Проверка_завершения", 1726, 0, 0.0, 0.1564310544611823, 0, 26, 0.0, 1.0, 1.0, 1.0, 5.783213268554197, 0.11860105335902162, 0.0], "isController": true}, {"data": ["_UC03_05_Очистка_корзины", 1726, 0, 0.0, 43.876593279258344, 10, 138, 40.0, 68.0, 74.0, 86.73000000000002, 5.7836008444191265, 2.038330020859163, 2.6093980372281607], "isController": true}, {"data": ["CHECK UC03 completion", 1726, 0, 0.0, 0.1564310544611823, 0, 26, 0.0, 1.0, 1.0, 1.0, 5.783213268554197, 0.11860105335902162, 0.0], "isController": false}, {"data": ["PACE_before_main_transaction", 1732, 0, 0.0, 14.716512702078479, 0, 783, 0.0, 1.0, 67.34999999999991, 362.0, 5.775739891621509, 0.03384222592746978, 0.0], "isController": false}, {"data": ["_UC03_03_Добавление_в_корзину", 1729, 0, 0.0, 404.9519953730476, 96, 645, 389.0, 541.0, 565.0, 601.0, 5.781506535543391, 3.702213462859923, 2.8956416805575524], "isController": true}, {"data": ["GET /order/api/v1/carts/{userId}", 1727, 0, 0.0, 179.78865083960665, 44, 384, 175.0, 240.20000000000005, 257.5999999999999, 292.0, 5.781720790090391, 3.8628228835369938, 2.122975602611316], "isController": false}, {"data": ["DELETE /order/api/v1/carts/{userId}", 1726, 0, 0.0, 43.876593279258344, 10, 138, 40.0, 68.0, 74.0, 86.73000000000002, 5.7836008444191265, 2.038330020859163, 2.6093980372281607], "isController": false}, {"data": ["_UC03_06_Logout", 1726, 0, 0.0, 94.47740440324448, 31, 284, 94.0, 118.0, 125.0, 142.73000000000002, 5.782418900402357, 3.899062152418331, 2.710508859563605], "isController": true}, {"data": ["_UC03_01_Логин", 1732, 0, 0.0, 99.9128175519631, 33, 241, 100.0, 123.0, 131.0, 147.67000000000007, 5.789292482944651, 5.4374730245961365, 1.8487291425028327], "isController": true}, {"data": ["GET /catalog/api/v1/products/{productId}", 1731, 0, 0.0, 156.78509532062404, 38, 316, 153.0, 207.0, 223.0, 251.0400000000002, 5.7914476611718735, 7.595841521643486, 2.1144777513558544], "isController": false}, {"data": ["POST /accountservice/accountrest/api/v1/logout", 1726, 0, 0.0, 94.47740440324448, 31, 284, 94.0, 118.0, 125.0, 142.73000000000002, 5.782418900402357, 3.899062152418331, 2.710508859563605], "isController": false}, {"data": ["_UC03_04_Проверка_корзины", 1727, 0, 0.0, 179.78865083960665, 44, 384, 175.0, 240.20000000000005, 257.5999999999999, 292.0, 5.781720790090391, 3.8628228835369938, 2.122975602611316], "isController": true}, {"data": ["_UC03_Добавление_товара_в_корзину", 1732, 0, 0.0, 978.1593533487298, 82, 1444, 964.0, 1237.0, 1283.0, 1352.67, 5.785328247232596, 26.607121812766806, 14.272805173351083], "isController": true}]}, function(index, item){
        switch(index){
            // Errors pct
            case 3:
                item = item.toFixed(2) + '%';
                break;
            // Mean
            case 4:
            // Mean
            case 7:
            // Median
            case 8:
            // Percentile 1
            case 9:
            // Percentile 2
            case 10:
            // Percentile 3
            case 11:
            // Throughput
            case 12:
            // Kbytes/s
            case 13:
            // Sent Kbytes/s
                item = item.toFixed(2);
                break;
        }
        return item;
    }, [[0, 0]], 0, summaryTableHeader);

    // Create error table
    createTable($("#errorsTable"), {"supportsControllersDiscrimination": false, "titles": ["Type of error", "Number of errors", "% in errors", "% in all samples"], "items": []}, function(index, item){
        switch(index){
            case 2:
            case 3:
                item = item.toFixed(2) + '%';
                break;
        }
        return item;
    }, [[1, 1]]);

        // Create top5 errors by sampler
    createTable($("#top5ErrorsBySamplerTable"), {"supportsControllersDiscrimination": false, "overall": {"data": ["Total", 13841, 0, "", "", "", "", "", "", "", "", "", ""], "isController": false}, "titles": ["Sample", "#Samples", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors"], "items": [{"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}]}, function(index, item){
        return item;
    }, [[0, 0]], 0);

});
