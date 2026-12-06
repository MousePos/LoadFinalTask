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
    createTable($("#apdexTable"), {"supportsControllersDiscrimination": true, "overall": {"data": [0.9687567412094629, 500, 1500, "Total"], "isController": false}, "titles": ["Apdex", "T (Toleration threshold)", "F (Frustration threshold)", "Label"], "items": [{"data": [1.0, 500, 1500, "POST /accountservice/accountrest/api/v1/login"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_02_Получение_товара"], "isController": true}, {"data": [1.0, 500, 1500, "POST /order/api/v1/carts/{userId}/product/{productId}/color/{color}"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_07_Проверка_завершения"], "isController": true}, {"data": [1.0, 500, 1500, "_UC03_05_Очистка_корзины"], "isController": true}, {"data": [1.0, 500, 1500, "CHECK UC03 completion"], "isController": false}, {"data": [0.5017201834862385, 500, 1500, "PACE_before_main_transaction"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_03_Добавление_в_корзину"], "isController": true}, {"data": [1.0, 500, 1500, "GET /order/api/v1/carts/{userId}"], "isController": false}, {"data": [1.0, 500, 1500, "DELETE /order/api/v1/carts/{userId}"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_06_Logout"], "isController": true}, {"data": [1.0, 500, 1500, "_UC03_01_Логин"], "isController": true}, {"data": [1.0, 500, 1500, "GET /catalog/api/v1/products/{productId}"], "isController": false}, {"data": [1.0, 500, 1500, "POST /accountservice/accountrest/api/v1/logout"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_04_Проверка_корзины"], "isController": true}, {"data": [1.0, 500, 1500, "_UC03_Добавление_товара_в_корзину"], "isController": true}]}, function(index, item){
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
    createTable($("#statisticsTable"), {"supportsControllersDiscrimination": true, "overall": {"data": ["Total", 6955, 0, 0.0, 124.82731847591666, 0, 802, 43.0, 690.0, 702.0, 712.0, 23.15670312473988, 13.300043491651266, 7.153479228054404], "isController": false}, "titles": ["Label", "#Samples", "FAIL", "Error %", "Average", "Min", "Max", "Median", "90th pct", "95th pct", "99th pct", "Transactions/s", "Received", "Sent"], "items": [{"data": ["POST /accountservice/accountrest/api/v1/login", 869, 0, 0.0, 40.0920598388953, 32, 87, 39.0, 47.0, 53.5, 65.29999999999995, 2.9121105596681063, 2.7322079082316555, 0.9299415556752645], "isController": false}, {"data": ["_UC03_02_Получение_товара", 869, 0, 0.0, 45.03452243958572, 38, 82, 45.0, 49.0, 50.0, 55.0, 2.9127254932192823, 3.8205169082206565, 1.0634477774965978], "isController": true}, {"data": ["POST /order/api/v1/carts/{userId}/product/{productId}/color/{color}", 869, 0, 0.0, 115.81703107019565, 99, 173, 115.0, 122.0, 128.5, 149.5999999999999, 2.9122179103077097, 1.8229572479540745, 1.458573286558556], "isController": false}, {"data": ["_UC03_07_Проверка_завершения", 869, 0, 0.0, 0.14499424626006888, 0, 24, 0.0, 1.0, 1.0, 1.0, 2.913594651592419, 0.05975145281586015, 0.0], "isController": true}, {"data": ["_UC03_05_Очистка_корзины", 869, 0, 0.0, 12.111622554660523, 10, 26, 12.0, 13.0, 14.0, 15.0, 2.913340686529236, 1.0267782871048634, 1.3144173800551824], "isController": true}, {"data": ["CHECK UC03 completion", 869, 0, 0.0, 0.14499424626006888, 0, 24, 0.0, 1.0, 1.0, 1.0, 2.913594651592419, 0.05975145281586015, 0.0], "isController": false}, {"data": ["PACE_before_main_transaction", 872, 0, 0.0, 695.7006880733941, 1, 802, 700.0, 711.0, 714.0, 726.0, 2.903327839651068, 0.017011686560455475, 0.0], "isController": false}, {"data": ["_UC03_03_Добавление_в_корзину", 869, 0, 0.0, 115.81703107019565, 99, 173, 115.0, 122.0, 128.5, 149.5999999999999, 2.9122179103077097, 1.8229572479540745, 1.458573286558556], "isController": true}, {"data": ["GET /order/api/v1/carts/{userId}", 869, 0, 0.0, 51.46605293440733, 43, 87, 51.0, 55.0, 57.0, 61.299999999999955, 2.9129012362232176, 1.9451803310869247, 1.0695809226757127], "isController": false}, {"data": ["DELETE /order/api/v1/carts/{userId}", 869, 0, 0.0, 12.111622554660526, 10, 26, 12.0, 13.0, 14.0, 15.0, 2.913350453597602, 1.0267817294121, 1.3144217866817307], "isController": false}, {"data": ["_UC03_06_Logout", 869, 0, 0.0, 36.280782508630615, 29, 74, 36.0, 40.0, 42.0, 49.59999999999991, 2.9131941883619734, 1.964412998913838, 1.3655597757946751], "isController": true}, {"data": ["_UC03_01_Логин", 869, 0, 0.0, 40.0920598388953, 32, 87, 39.0, 47.0, 53.5, 65.29999999999995, 2.9104720055463082, 2.7306705797415742, 0.9294183064586354], "isController": true}, {"data": ["GET /catalog/api/v1/products/{productId}", 869, 0, 0.0, 45.034522439585714, 38, 82, 45.0, 49.0, 50.0, 55.0, 2.9127254932192823, 3.8205169082206565, 1.0634477774965978], "isController": false}, {"data": ["POST /accountservice/accountrest/api/v1/logout", 869, 0, 0.0, 36.280782508630615, 29, 74, 36.0, 40.0, 42.0, 49.59999999999991, 2.9131941883619734, 1.964412998913838, 1.3655597757946751], "isController": false}, {"data": ["_UC03_04_Проверка_корзины", 869, 0, 0.0, 51.46605293440733, 43, 87, 51.0, 55.0, 57.0, 61.299999999999955, 2.9129110003452587, 1.9451868513828785, 1.0695845079392747], "isController": true}, {"data": ["_UC03_Добавление_товара_в_корзину", 869, 0, 0.0, 300.9470655926353, 263, 419, 298.0, 317.0, 329.0, 354.0, 2.908046823234926, 13.350552453601761, 7.189841977438375], "isController": true}]}, function(index, item){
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
    createTable($("#top5ErrorsBySamplerTable"), {"supportsControllersDiscrimination": false, "overall": {"data": ["Total", 6955, 0, "", "", "", "", "", "", "", "", "", ""], "isController": false}, "titles": ["Sample", "#Samples", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors"], "items": [{"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}]}, function(index, item){
        return item;
    }, [[0, 0]], 0);

});
